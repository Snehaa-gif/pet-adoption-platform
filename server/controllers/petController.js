const mongoose = require("mongoose");
const Pet = require("../models/Pet");
const User = require("../models/User");
const Application = require("../models/Application");
const Visit = require("../models/Visit");
const Review = require("../models/Review");
const AppError = require("../utils/AppError");
const notifications = require("../utils/notifications");
const { deleteFiles } = require("../utils/media");
const { pick, containsRegex, escapeRegex, paging, found, sameId } = require("../utils/helpers");

const EDITABLE = ["name", "species", "breed", "ageMonths", "gender", "size", "color", "city", "description", "medicalHistory", "vaccinated", "neutered", "goodWith", "adoptionFee", "media"];

// Age groups in months
const AGE_GROUPS = { baby: [0, 11], young: [12, 35], adult: [36, 95], senior: [96, 360] };

const list = (value) => (value ? String(value).split(",").map((v) => v.trim()).filter(Boolean) : []);

/**
 * GET /api/pets
 * Filters: q, species, breed, size, gender, ageGroup, minAge, maxAge (years), city, vaccinated, neutered,
 *          goodWith, status (default "available", or "all"), owner, fostered=true
 * Sort:    relevance | newest | oldest | age_asc | age_desc | name | location (pets in `near` city first)
 */
async function searchPets(req, res) {
  const { query } = req;
  const match = {};

  if (query.status !== "all") match.status = { $in: list(query.status || "available") };
  if (query.species) match.species = { $in: list(query.species) };
  if (query.size) match.size = { $in: list(query.size) };
  if (query.gender) match.gender = query.gender;
  if (query.breed) match.breed = containsRegex(query.breed);
  if (query.city) match.city = containsRegex(query.city);
  if (query.vaccinated === "true") match.vaccinated = true;
  if (query.neutered === "true") match.neutered = true;
  if (query.goodWith) match.goodWith = { $all: list(query.goodWith) };
  if (query.fostered === "true") match.foster = { $ne: null };
  if (query.owner && mongoose.isValidObjectId(query.owner)) match.owner = new mongoose.Types.ObjectId(query.owner);

  // Age: groups and/or a range in years
  const ageRanges = list(query.ageGroup).filter((g) => AGE_GROUPS[g]).map((g) => ({ ageMonths: { $gte: AGE_GROUPS[g][0], $lte: AGE_GROUPS[g][1] } }));
  if (ageRanges.length) match.$or = ageRanges;
  if (query.minAge || query.maxAge) {
    match.ageMonths = {};
    if (query.minAge) match.ageMonths.$gte = Number(query.minAge) * 12;
    if (query.maxAge) match.ageMonths.$lte = Number(query.maxAge) * 12 + 11;
  }

  // Free-text search across name, breed, city, colour and description, scored for "relevance"
  const pipeline = [];
  if (query.q) {
    const words = String(query.q).trim().split(/\s+/).slice(0, 5).map(escapeRegex);
    const anyWord = new RegExp(words.join("|"), "i");
    match.$and = [{ $or: ["name", "breed", "city", "color", "description", "species"].map((f) => ({ [f]: anyWord })) }];
    pipeline.push({ $match: match });
    const scoreFor = (field, weight) => ({ $cond: [{ $regexMatch: { input: { $ifNull: [`$${field}`, ""] }, regex: anyWord } }, weight, 0] });
    pipeline.push({ $addFields: { relevance: { $add: [scoreFor("name", 5), scoreFor("breed", 4), scoreFor("species", 3), scoreFor("city", 2), scoreFor("color", 1), scoreFor("description", 1)] } } });
  } else {
    pipeline.push({ $match: match });
  }

  // "Near me": pets in the chosen city first
  const near = query.near || query.city;
  if (near) {
    pipeline.push({ $addFields: { nearby: { $cond: [{ $regexMatch: { input: "$city", regex: new RegExp(`^${escapeRegex(near)}`, "i") } }, 1, 0] } } });
  }

  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    age_asc: { ageMonths: 1, createdAt: -1 },
    age_desc: { ageMonths: -1, createdAt: -1 },
    name: { name: 1 },
    rating: { ratingAvg: -1, ratingCount: -1 },
    location: near ? { nearby: -1, createdAt: -1 } : { city: 1, createdAt: -1 },
    relevance: query.q ? { relevance: -1, createdAt: -1 } : { createdAt: -1 },
  };
  const sort = sorts[query.sort] || (query.q ? sorts.relevance : sorts.newest);
  pipeline.push({ $sort: { ...sort, _id: 1 } });

  const { page, limit, skip } = paging(query, 12);
  pipeline.push({
    $facet: {
      pets: [
        { $skip: skip },
        { $limit: limit },
        { $lookup: { from: "users", localField: "owner", foreignField: "_id", as: "owner", pipeline: [{ $project: { name: 1, city: 1, role: 1, ratingAvg: 1, ratingCount: 1 } }] } },
        { $unwind: "$owner" },
        { $project: { fosterUpdates: 0, medicalHistory: 0 } },
      ],
      total: [{ $count: "n" }],
    },
  });

  const [result] = await Pet.aggregate(pipeline);
  const total = result.total[0]?.n || 0;
  res.json({ success: true, pets: result.pets, total, page, pages: Math.ceil(total / limit) });
}

// GET /api/pets/meta  -> values for the filter dropdowns
async function filterOptions(req, res) {
  const [breeds, cities] = await Promise.all([
    Pet.distinct("breed", { status: { $ne: "adopted" } }),
    Pet.distinct("city", { status: { $ne: "adopted" } }),
  ]);
  res.json({ success: true, species: Pet.SPECIES, sizes: Pet.SIZES, breeds: breeds.sort(), cities: cities.sort(), ageGroups: Object.keys(AGE_GROUPS) });
}

// GET /api/pets/:id
async function getPet(req, res) {
  const pet = found(
    await Pet.findById(req.params.id)
      .populate("owner", "name city role phone email address website ratingAvg ratingCount bio")
      .populate("foster", "name city")
      .populate("fosterUpdates.author", "name role"),
    "Pet"
  );
  // Foster progress notes are only for the owner and the foster parent
  const canSeeUpdates = req.user && (sameId(pet.owner, req.user) || sameId(pet.foster, req.user));
  const data = pet.toObject();
  if (!canSeeUpdates) delete data.fosterUpdates;

  let myApplication = null;
  if (req.user) {
    myApplication = await Application.findOne({ pet: pet._id, applicant: req.user._id }).sort({ createdAt: -1 }).select("status createdAt");
  }
  const similar = await Pet.find({ _id: { $ne: pet._id }, species: pet.species, status: "available" })
    .sort({ city: pet.city ? -1 : 1, createdAt: -1 })
    .limit(4)
    .select("name breed ageMonths gender size city media status species");

  res.json({ success: true, pet: data, myApplication, similar });
}

// POST /api/pets   (shelters and foster parents)
async function createPet(req, res) {
  const data = pick(req.body, EDITABLE);
  const pet = await Pet.create({
    ...data,
    city: data.city || req.user.city,
    owner: req.user._id,
    // A foster parent listing a pet is also the one caring for it
    foster: req.user.role === "foster" ? req.user._id : null,
  });
  notifications.newListing(pet, req.user).catch((err) => console.error("New listing emails failed:", err.message));
  res.status(201).json({ success: true, pet });
}

// Owner can change everything; the foster parent caring for the pet can update its profile
async function loadEditablePet(req) {
  const pet = found(await Pet.findById(req.params.id), "Pet");
  const isOwner = sameId(pet.owner, req.user);
  const isFoster = sameId(pet.foster, req.user);
  if (!isOwner && !isFoster) throw new AppError("You can only change pets you listed or are fostering", 403);
  return { pet, isOwner };
}

// PATCH /api/pets/:id
async function updatePet(req, res) {
  const { pet, isOwner } = await loadEditablePet(req);
  const data = pick(req.body, isOwner ? [...EDITABLE, "status"] : EDITABLE);

  // Delete uploaded files that were removed from the gallery
  if (data.media) {
    const kept = new Set(data.media.map((m) => String(m.fileId || "")));
    const removed = pet.media.filter((m) => m.fileId && !kept.has(String(m.fileId))).map((m) => m.fileId);
    await deleteFiles(removed);
  }
  Object.assign(pet, data);
  await pet.save();
  res.json({ success: true, pet });
}

// DELETE /api/pets/:id   (owner only)
async function deletePet(req, res) {
  const pet = found(await Pet.findById(req.params.id), "Pet");
  if (!sameId(pet.owner, req.user)) throw new AppError("Only the shelter that listed this pet can remove it", 403);

  await Application.updateMany(
    { pet: pet._id, status: { $in: Application.OPEN_STATUSES } },
    { $set: { status: "rejected", decisionNote: "The listing was removed" }, $push: { history: { status: "rejected", note: "Listing removed", by: req.user._id } } }
  );
  await Visit.updateMany({ pet: pet._id, status: { $in: ["requested", "confirmed"] } }, { $set: { status: "cancelled", response: "The listing was removed" } });
  await Review.deleteMany({ targetType: "pet", target: pet._id });
  await User.updateMany({ favorites: pet._id }, { $pull: { favorites: pet._id } });
  await deleteFiles(pet.media.map((m) => m.fileId));
  await pet.deleteOne();
  res.json({ success: true, message: `${pet.name} was removed` });
}

// GET /api/pets/mine   (pets I listed, with open application counts)
async function myPets(req, res) {
  const pets = await Pet.find({ owner: req.user._id }).populate("foster", "name city").sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { owner: req.user._id, status: { $in: Application.OPEN_STATUSES } } },
    { $group: { _id: "$pet", n: { $sum: 1 } } },
  ]);
  const byPet = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ success: true, pets: pets.map((p) => ({ ...p, openApplications: byPet[String(p._id)] || 0 })) });
}

// GET /api/pets/fostering   (pets in foster care that I look after, or that I placed with a foster parent)
async function fosteringPets(req, res) {
  const pets = await Pet.find({ foster: { $ne: null }, $or: [{ foster: req.user._id }, { owner: req.user._id }] })
    .populate("owner", "name city email phone")
    .populate("foster", "name city email phone")
    .populate("fosterUpdates.author", "name role")
    .sort({ updatedAt: -1 });
  res.json({ success: true, pets });
}

// PATCH /api/pets/:id/foster  { fosterId | null }   (owner places the pet with a foster parent, or ends foster care)
async function assignFoster(req, res) {
  const pet = found(await Pet.findById(req.params.id), "Pet");
  if (!sameId(pet.owner, req.user)) throw new AppError("Only the shelter that listed this pet can arrange foster care", 403);

  if (!req.body.fosterId) {
    pet.foster = null;
    pet.fosterUpdates.push({ author: req.user._id, note: "Foster care ended. The pet is back with the shelter.", health: "good" });
    await pet.save();
    return res.json({ success: true, pet });
  }
  const foster = found(await User.findOne({ _id: req.body.fosterId, role: "foster" }), "Foster parent");
  pet.foster = foster._id;
  pet.fosterUpdates.push({ author: req.user._id, note: `Placed in foster care with ${foster.name}.`, health: "good" });
  await pet.save();
  notifications.fosterAssigned(pet, foster, req.user);
  res.json({ success: true, pet });
}

// POST /api/pets/:id/updates  { note, health, weightKg }   (foster parent or owner)
async function addFosterUpdate(req, res) {
  const pet = found(await Pet.findById(req.params.id), "Pet");
  if (!pet.foster) throw new AppError("This pet isn't in foster care");
  if (!sameId(pet.foster, req.user) && !sameId(pet.owner, req.user)) throw new AppError("Only the foster parent or the shelter can post updates", 403);
  pet.fosterUpdates.push({ author: req.user._id, ...pick(req.body, ["note", "health", "weightKg"]) });
  await pet.save();
  await pet.populate("fosterUpdates.author", "name role");
  res.status(201).json({ success: true, updates: pet.fosterUpdates });
}

module.exports = { searchPets, filterOptions, getPet, createPet, updatePet, deletePet, myPets, fosteringPets, assignFoster, addFosterUpdate };
