const Application = require("../models/Application");
const Pet = require("../models/Pet");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const notifications = require("../utils/notifications");
const { pick, found, sameId } = require("../utils/helpers");

const populateAll = (query) =>
  query
    .populate("pet", "name species breed ageMonths city media status")
    .populate("applicant", "name email phone city")
    .populate("owner", "name email phone city address");

// The pet shows "pending" while a meet-and-greet is planned and "adopted" once an application is approved
async function refreshPetStatus(petId) {
  const pet = await Pet.findById(petId);
  if (!pet) return;
  const statuses = await Application.distinct("status", { pet: petId });
  pet.status = statuses.includes("approved") ? "adopted" : statuses.includes("meet_scheduled") ? "pending" : pet.status === "adopted" ? "adopted" : "available";
  await pet.save();
}

// POST /api/applications  { petId, details }
async function apply(req, res) {
  const pet = found(await Pet.findById(req.body.petId).populate("owner"), "Pet");
  if (pet.status === "adopted") throw new AppError(`${pet.name} has already been adopted`);
  if (sameId(pet.owner, req.user)) throw new AppError("You can't apply for your own listing");
  if (req.user.role === "shelter") throw new AppError("Shelter accounts can't adopt. Use an adopter account.", 403);

  const existing = await Application.findOne({ pet: pet._id, applicant: req.user._id, status: { $in: Application.OPEN_STATUSES } });
  if (existing) throw new AppError("You already have an open application for this pet", 409);

  const application = await Application.create({
    pet: pet._id,
    applicant: req.user._id,
    owner: pet.owner._id,
    details: pick(req.body.details, ["homeType", "hasYard", "hasChildren", "otherPets", "experience", "reason"]),
    history: [{ status: "submitted", by: req.user._id }],
  });
  notifications.newApplication(application, pet, pet.owner, req.user);
  notifications.applicationStatus(application, pet, req.user);
  res.status(201).json({ success: true, application });
}

// GET /api/applications/mine?status=
async function myApplications(req, res) {
  const filter = { applicant: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  const applications = await populateAll(Application.find(filter).sort({ updatedAt: -1 }));
  res.json({ success: true, applications });
}

// GET /api/applications/received?status=&pet=
async function receivedApplications(req, res) {
  const filter = { owner: req.user._id };
  if (req.query.status === "open") filter.status = { $in: Application.OPEN_STATUSES };
  else if (req.query.status) filter.status = req.query.status;
  if (req.query.pet) filter.pet = req.query.pet;
  const applications = await populateAll(Application.find(filter).sort({ updatedAt: -1 }));
  res.json({ success: true, applications });
}

async function loadForUser(req) {
  const application = found(await populateAll(Application.findById(req.params.id)), "Application");
  const isOwner = sameId(application.owner, req.user);
  const isApplicant = sameId(application.applicant, req.user);
  if (!isOwner && !isApplicant) throw new AppError("This isn't your application", 403);
  return { application, isOwner, isApplicant };
}

// GET /api/applications/:id
async function getApplication(req, res) {
  const { application } = await loadForUser(req);
  await application.populate("history.by", "name role");
  res.json({ success: true, application });
}

// PATCH /api/applications/:id/status  { status, note, infoRequest, meeting: { at, place, note } }   (shelter)
async function updateStatus(req, res) {
  const { application, isOwner } = await loadForUser(req);
  if (!isOwner) throw new AppError("Only the shelter can change the status", 403);
  if (!Application.OPEN_STATUSES.includes(application.status)) throw new AppError(`This application is already ${application.status}`);

  const { status, note } = req.body;
  if (!["under_review", "info_requested", "meet_scheduled", "approved", "rejected"].includes(status)) throw new AppError("Unknown status");

  if (status === "info_requested") {
    if (!req.body.infoRequest?.trim()) throw new AppError("Write what information you need");
    application.infoRequest = req.body.infoRequest.trim();
    application.infoResponse = undefined;
  }
  if (status === "meet_scheduled") {
    const at = new Date(req.body.meeting?.at);
    if (Number.isNaN(at.getTime())) throw new AppError("Pick a date and time for the meet-and-greet");
    if (at < new Date()) throw new AppError("The meet-and-greet must be in the future");
    application.meeting = { at, place: req.body.meeting.place, note: req.body.meeting.note };
  }
  if (status === "approved" || status === "rejected") application.decisionNote = note;

  application.status = status;
  application.history.push({ status, note: note || req.body.infoRequest || undefined, by: req.user._id });
  await application.save();

  // Approving one application closes the others for the same pet
  if (status === "approved") {
    const others = await Application.find({ pet: application.pet._id, _id: { $ne: application._id }, status: { $in: Application.OPEN_STATUSES } }).populate("applicant");
    for (const other of others) {
      other.status = "rejected";
      other.decisionNote = `${application.pet.name} has been adopted by another family.`;
      other.history.push({ status: "rejected", note: other.decisionNote, by: req.user._id });
      await other.save();
      notifications.applicationStatus(other, application.pet, other.applicant, other.decisionNote);
    }
  }
  await refreshPetStatus(application.pet._id);

  const applicant = await User.findById(application.applicant._id);
  notifications.applicationStatus(application, application.pet, applicant, note);
  res.json({ success: true, application });
}

// PATCH /api/applications/:id/respond  { infoResponse }   (adopter answers an information request)
async function respond(req, res) {
  const { application, isApplicant } = await loadForUser(req);
  if (!isApplicant) throw new AppError("Only the applicant can answer", 403);
  if (application.status !== "info_requested") throw new AppError("The shelter hasn't asked for more information");
  if (!req.body.infoResponse?.trim()) throw new AppError("Write your answer");

  application.infoResponse = req.body.infoResponse.trim();
  application.status = "under_review";
  application.history.push({ status: "under_review", note: "Applicant answered the shelter's question", by: req.user._id });
  await application.save();
  notifications.applicationAnswered(application, application.pet, application.owner, req.user);
  res.json({ success: true, application });
}

// PATCH /api/applications/:id/withdraw   (adopter)
async function withdraw(req, res) {
  const { application, isApplicant } = await loadForUser(req);
  if (!isApplicant) throw new AppError("Only the applicant can withdraw", 403);
  if (!Application.OPEN_STATUSES.includes(application.status)) throw new AppError(`This application is already ${application.status}`);
  application.status = "withdrawn";
  application.history.push({ status: "withdrawn", by: req.user._id });
  await application.save();
  await refreshPetStatus(application.pet._id);
  res.json({ success: true, application });
}

module.exports = { apply, myApplications, receivedApplications, getApplication, updateStatus, respond, withdraw };
