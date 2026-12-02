const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ROLES = ["adopter", "shelter", "foster"];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    // adopter: looks for pets | shelter: an organisation listing pets | foster: looks after pets at home
    role: { type: String, enum: ROLES, default: "adopter" },
    phone: { type: String, trim: true, maxlength: 30 },
    city: { type: String, trim: true, maxlength: 60 },
    bio: { type: String, trim: true, maxlength: 1000 },
    // Shelter details
    address: { type: String, trim: true, maxlength: 200 },
    website: { type: String, trim: true, maxlength: 200 },
    // Foster details: how many pets they can take at once
    fosterCapacity: { type: Number, min: 0, max: 20, default: 1 },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Pet" }],
    // Email preferences
    notifyNewListings: { type: Boolean, default: true },
    preferredSpecies: [{ type: String, enum: ["dog", "cat", "rabbit", "bird", "other"] }],
    notifyApplicationUpdates: { type: Boolean, default: true },
    // Average review score (for shelters and fosters)
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, city: 1 });

// Hash the password whenever it is set or changed
userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Public view of a user (never includes the password)
userSchema.methods.toPublic = function toPublic() {
  const { _id, name, email, role, phone, city, bio, address, website, fosterCapacity, ratingAvg, ratingCount, createdAt } = this;
  return { _id, name, email, role, phone, city, bio, address, website, fosterCapacity, ratingAvg, ratingCount, createdAt };
};

userSchema.statics.ROLES = ROLES;

module.exports = mongoose.model("User", userSchema);
