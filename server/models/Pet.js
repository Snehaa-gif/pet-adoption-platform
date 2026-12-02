const mongoose = require("mongoose");

const SPECIES = ["dog", "cat", "rabbit", "bird", "other"];
const SIZES = ["small", "medium", "large"];
const STATUSES = ["available", "pending", "adopted"];

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    type: { type: String, enum: ["image", "video"], default: "image" },
    // Set when the file was uploaded to this server (so it can be deleted with the pet)
    fileId: { type: mongoose.Schema.Types.ObjectId },
  },
  { _id: false }
);

// Progress notes written by the foster parent (or the shelter) while a pet is in foster care
const fosterUpdateSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    health: { type: String, enum: ["good", "needs_attention", "vet_visit"], default: "good" },
    weightKg: { type: Number, min: 0, max: 200 },
  },
  { timestamps: true }
);

const petSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Pet name is required"], trim: true, maxlength: 60 },
    species: { type: String, enum: SPECIES, required: true },
    breed: { type: String, trim: true, maxlength: 80, default: "Mixed" },
    ageMonths: { type: Number, required: [true, "Age is required"], min: 0, max: 360 },
    gender: { type: String, enum: ["male", "female"], required: true },
    size: { type: String, enum: SIZES, required: true },
    color: { type: String, trim: true, maxlength: 60 },
    city: { type: String, required: [true, "City is required"], trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 3000 },
    medicalHistory: { type: String, trim: true, maxlength: 3000 },
    vaccinated: { type: Boolean, default: false },
    neutered: { type: Boolean, default: false },
    goodWith: [{ type: String, enum: ["kids", "dogs", "cats"] }],
    adoptionFee: { type: Number, min: 0, default: 0 },
    media: { type: [mediaSchema], validate: [(list) => list.length <= 12, "Up to 12 photos or videos"] },
    status: { type: String, enum: STATUSES, default: "available" },
    // The shelter (or foster parent) who listed the pet and handles its applications
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // The foster parent currently caring for the pet, if any
    foster: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    fosterUpdates: [fosterUpdateSchema],
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

petSchema.index({ status: 1, species: 1, size: 1, ageMonths: 1 });
petSchema.index({ owner: 1 });
petSchema.index({ foster: 1 });

petSchema.statics.SPECIES = SPECIES;
petSchema.statics.SIZES = SIZES;
petSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Pet", petSchema);
