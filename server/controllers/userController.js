const mongoose = require("mongoose");
const User = require("../models/User");
const Pet = require("../models/Pet");
const Application = require("../models/Application");
const Visit = require("../models/Visit");
const { Conversation, Message } = require("../models/Conversation");
const AppError = require("../utils/AppError");
const { pick, containsRegex, found } = require("../utils/helpers");
const { PASSWORD_RULE } = require("./authController");

const PUBLIC_FIELDS = "name role city bio address website phone email fosterCapacity ratingAvg ratingCount createdAt";

// PATCH /api/users/me
async function updateMe(req, res) {
  const fields = ["name", "phone", "city", "bio", "address", "website", "fosterCapacity", "notifyNewListings", "notifyApplicationUpdates", "preferredSpecies"];
  Object.assign(req.user, pick(req.body, fields));
  await req.user.save();
  res.json({ success: true, user: { ...req.user.toPublic(), notifyNewListings: req.user.notifyNewListings, notifyApplicationUpdates: req.user.notifyApplicationUpdates, preferredSpecies: req.user.preferredSpecies, favorites: req.user.favorites } });
}

// PATCH /api/users/me/password
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword || ""))) throw new AppError("Your current password is wrong", 401);
  if (!PASSWORD_RULE.test(newPassword || "")) throw new AppError("New password needs at least 8 characters, including a letter and a number");
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: "Password changed" });
}

// GET /api/users/me/favorites
async function getFavorites(req, res) {
  const pets = await Pet.find({ _id: { $in: req.user.favorites } }).populate("owner", "name city role ratingAvg");
  res.json({ success: true, pets });
}

// POST /api/users/me/favorites/:petId   DELETE /api/users/me/favorites/:petId
async function addFavorite(req, res) {
  found(await Pet.exists({ _id: req.params.petId }), "Pet");
  await User.updateOne({ _id: req.user._id }, { $addToSet: { favorites: req.params.petId } });
  res.json({ success: true, favorites: [...new Set([...req.user.favorites.map(String), req.params.petId])] });
}
async function removeFavorite(req, res) {
  await User.updateOne({ _id: req.user._id }, { $pull: { favorites: req.params.petId } });
  res.json({ success: true, favorites: req.user.favorites.map(String).filter((id) => id !== req.params.petId) });
}

// GET /api/users/me/summary  -> numbers for the dashboard
async function summary(req, res) {
  const id = req.user._id;
  const myConversations = await Conversation.find({ participants: id }).distinct("_id");
  const [unreadMessages, myApplications, receivedOpen, myVisits, receivedVisits, myPets, fostering] = await Promise.all([
    Message.countDocuments({ conversation: { $in: myConversations }, sender: { $ne: id }, readAt: null }),
    Application.countDocuments({ applicant: id, status: { $in: Application.OPEN_STATUSES } }),
    Application.countDocuments({ owner: id, status: { $in: Application.OPEN_STATUSES } }),
    Visit.countDocuments({ visitor: id, status: { $in: ["requested", "confirmed"] } }),
    Visit.countDocuments({ owner: id, status: "requested" }),
    Pet.countDocuments({ owner: id }),
    Pet.countDocuments({ foster: id }),
  ]);
  res.json({
    success: true,
    summary: { unreadMessages, myApplications, receivedOpen, myVisits, receivedVisits, myPets, fostering, favorites: req.user.favorites.length },
  });
}

// GET /api/users/shelters?q=&city=   (shelters and the number of pets they have available)
async function listShelters(req, res) {
  const match = { role: "shelter" };
  if (req.query.city) match.city = containsRegex(req.query.city);
  if (req.query.q) match.name = containsRegex(req.query.q);
  const shelters = await User.aggregate([
    { $match: match },
    { $lookup: { from: "pets", let: { id: "$_id" }, pipeline: [{ $match: { $expr: { $eq: ["$owner", "$$id"] }, status: "available" } }, { $count: "n" }], as: "pets" } },
    { $addFields: { availablePets: { $ifNull: [{ $first: "$pets.n" }, 0] } } },
    { $project: { name: 1, city: 1, bio: 1, address: 1, website: 1, ratingAvg: 1, ratingCount: 1, availablePets: 1, createdAt: 1 } },
    { $sort: req.query.sort === "rating" ? { ratingAvg: -1, ratingCount: -1 } : { availablePets: -1, name: 1 } },
  ]);
  res.json({ success: true, shelters });
}

// GET /api/users/fosters?city=   (foster parents and how many pets they're caring for)
async function listFosters(req, res) {
  const match = { role: "foster" };
  if (req.query.city) match.city = containsRegex(req.query.city);
  const fosters = await User.aggregate([
    { $match: match },
    { $lookup: { from: "pets", localField: "_id", foreignField: "foster", as: "pets" } },
    {
      $project: {
        name: 1, city: 1, bio: 1, fosterCapacity: 1, ratingAvg: 1, ratingCount: 1,
        currentlyFostering: { $size: { $filter: { input: "$pets", cond: { $ne: ["$$this.status", "adopted"] } } } },
      },
    },
    { $sort: { name: 1 } },
  ]);
  res.json({ success: true, fosters });
}

// GET /api/users/:id   (public profile of a shelter or foster parent, with their pets)
async function getProfile(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Invalid profile id");
  const user = found(await User.findById(req.params.id).select(PUBLIC_FIELDS), "Profile");
  if (user.role === "adopter") throw new AppError("This profile is private", 403);
  const pets = await Pet.find({ $or: [{ owner: user._id }, { foster: user._id }], status: { $ne: "adopted" } }).sort({ createdAt: -1 });
  const adoptedCount = await Pet.countDocuments({ owner: user._id, status: "adopted" });
  res.json({ success: true, profile: user, pets, adoptedCount });
}

module.exports = { updateMe, changePassword, getFavorites, addFavorite, removeFavorite, summary, listShelters, listFosters, getProfile };
