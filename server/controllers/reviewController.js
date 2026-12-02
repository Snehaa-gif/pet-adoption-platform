const mongoose = require("mongoose");
const Review = require("../models/Review");
const Pet = require("../models/Pet");
const User = require("../models/User");
const Application = require("../models/Application");
const Visit = require("../models/Visit");
const AppError = require("../utils/AppError");
const { paging, found, sameId } = require("../utils/helpers");

// Keep the average rating stored on the shelter / pet up to date
async function refreshRating(targetType, target) {
  const [stats] = await Review.aggregate([
    { $match: { targetType, target: new mongoose.Types.ObjectId(target) } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const update = { ratingAvg: stats ? Math.round(stats.avg * 10) / 10 : 0, ratingCount: stats?.count || 0 };
  await (targetType === "pet" ? Pet : User).updateOne({ _id: target }, update);
}

/**
 * GET /api/reviews?targetType=user|pet&target=<id>&rating=5&minRating=4&withComment=true&sort=newest|oldest|highest|lowest&page=
 * Returns the reviews plus a summary (average, count, how many of each star)
 */
async function listReviews(req, res) {
  const { targetType, target } = req.query;
  if (!["user", "pet"].includes(targetType) || !mongoose.isValidObjectId(target)) throw new AppError("Say which shelter or pet");
  const base = { targetType, target: new mongoose.Types.ObjectId(target) };

  const filter = { ...base };
  if (req.query.rating) filter.rating = Number(req.query.rating);
  else if (req.query.minRating) filter.rating = { $gte: Number(req.query.minRating) };
  if (req.query.verified === "true") filter.verified = true;

  const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, highest: { rating: -1, createdAt: -1 }, lowest: { rating: 1, createdAt: -1 } };
  const { page, limit, skip } = paging(req.query, 10);

  const [reviews, total, breakdownRows] = await Promise.all([
    Review.find(filter).sort(sorts[req.query.sort] || sorts.newest).skip(skip).limit(limit).populate("author", "name role city"),
    Review.countDocuments(filter),
    Review.aggregate([{ $match: base }, { $group: { _id: "$rating", n: { $sum: 1 } } }]),
  ]);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  breakdownRows.forEach((row) => (breakdown[row._id] = row.n));
  const count = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const avg = count ? Math.round((Object.entries(breakdown).reduce((sum, [stars, n]) => sum + stars * n, 0) / count) * 10) / 10 : 0;

  res.json({ success: true, reviews, total, page, pages: Math.ceil(total / limit), summary: { avg, count, breakdown } });
}

// POST /api/reviews  { targetType, target, rating, title, comment }   (creates or updates my review)
async function saveReview(req, res) {
  const { targetType, target, rating, title, comment } = req.body;
  if (!["user", "pet"].includes(targetType) || !mongoose.isValidObjectId(target)) throw new AppError("Say which shelter or pet you're reviewing");

  let verified = false;
  if (targetType === "user") {
    const reviewed = found(await User.findById(target), "Shelter");
    if (reviewed.role === "adopter") throw new AppError("Only shelters and foster parents can be reviewed");
    if (sameId(reviewed, req.user)) throw new AppError("You can't review yourself");
    verified = Boolean(await Application.exists({ applicant: req.user._id, owner: target })) || Boolean(await Visit.exists({ visitor: req.user._id, owner: target }));
  } else {
    const pet = found(await Pet.findById(target), "Pet");
    if (sameId(pet.owner, req.user)) throw new AppError("You can't review your own listing");
    verified = Boolean(await Application.exists({ applicant: req.user._id, pet: target })) || Boolean(await Visit.exists({ visitor: req.user._id, pet: target }));
  }

  const review = await Review.findOneAndUpdate(
    { author: req.user._id, targetType, target },
    { rating, title, comment, verified },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate("author", "name role city");
  await refreshRating(targetType, target);
  res.status(201).json({ success: true, review });
}

// DELETE /api/reviews/:id   (author only)
async function deleteReview(req, res) {
  const review = found(await Review.findById(req.params.id), "Review");
  if (!sameId(review.author, req.user)) throw new AppError("You can only delete your own review", 403);
  await review.deleteOne();
  await refreshRating(review.targetType, review.target);
  res.json({ success: true });
}

module.exports = { listReviews, saveReview, deleteReview };
