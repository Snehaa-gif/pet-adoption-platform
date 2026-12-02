const Visit = require("../models/Visit");
const Pet = require("../models/Pet");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const notifications = require("../utils/notifications");
const { found, sameId } = require("../utils/helpers");

const populate = (query) =>
  query.populate("pet", "name species breed media city status").populate("visitor", "name email phone city").populate("owner", "name email phone city address");

// POST /api/visits  { petId, requestedFor, note }
async function requestVisit(req, res) {
  const pet = found(await Pet.findById(req.body.petId).populate("owner"), "Pet");
  if (sameId(pet.owner, req.user)) throw new AppError("This is your own listing");
  if (pet.status === "adopted") throw new AppError(`${pet.name} has already been adopted`);
  const when = new Date(req.body.requestedFor);
  if (Number.isNaN(when.getTime()) || when < new Date()) throw new AppError("Pick a date and time in the future");

  const clash = await Visit.exists({ pet: pet._id, visitor: req.user._id, status: { $in: ["requested", "confirmed"] } });
  if (clash) throw new AppError("You already have a visit booked for this pet", 409);

  const visit = await Visit.create({ pet: pet._id, visitor: req.user._id, owner: pet.owner._id, requestedFor: when, note: req.body.note });
  notifications.visitRequested(visit, pet, pet.owner, req.user);
  res.status(201).json({ success: true, visit });
}

// GET /api/visits?as=visitor|owner
async function listVisits(req, res) {
  const filter = req.query.as === "owner" ? { owner: req.user._id } : req.query.as === "visitor" ? { visitor: req.user._id } : { $or: [{ owner: req.user._id }, { visitor: req.user._id }] };
  const visits = await populate(Visit.find(filter).sort({ requestedFor: 1 }));
  res.json({ success: true, visits });
}

// PATCH /api/visits/:id  { status, response, requestedFor }
// Shelter: confirmed / declined / completed (can also move the time). Visitor: cancelled.
async function updateVisit(req, res) {
  const visit = found(await populate(Visit.findById(req.params.id)), "Visit");
  const isOwner = sameId(visit.owner, req.user);
  const isVisitor = sameId(visit.visitor, req.user);
  const { status } = req.body;
  if (["declined", "cancelled", "completed"].includes(visit.status)) throw new AppError(`This visit is already ${visit.status}`);

  if (isOwner && ["confirmed", "declined", "completed"].includes(status)) {
    if (req.body.requestedFor) {
      const when = new Date(req.body.requestedFor);
      if (Number.isNaN(when.getTime())) throw new AppError("Invalid date");
      visit.requestedFor = when;
    }
    visit.response = req.body.response;
  } else if (!(isVisitor && status === "cancelled")) {
    throw new AppError("You can't make that change to this visit", 403);
  }
  visit.status = status;
  await visit.save();
  if (isOwner) notifications.visitUpdated(visit, visit.pet, await User.findById(visit.visitor._id));
  res.json({ success: true, visit });
}

module.exports = { requestVisit, listVisits, updateVisit };
