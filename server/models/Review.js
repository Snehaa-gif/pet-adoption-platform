const mongoose = require("mongoose");

// A rating (1-5) with a comment about a shelter / foster parent (targetType "user") or a pet
const reviewSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["user", "pet"], required: true },
    target: { type: mongoose.Schema.Types.ObjectId, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, required: [true, "Please write a short comment"], trim: true, maxlength: 2000 },
    // True when the author adopted from / applied to this shelter (shown as a badge)
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One review per person per shelter or pet (they can edit it)
reviewSchema.index({ author: 1, targetType: 1, target: 1 }, { unique: true });
reviewSchema.index({ targetType: 1, target: 1, createdAt: -1 });

module.exports = mongoose.model("Review", reviewSchema);
