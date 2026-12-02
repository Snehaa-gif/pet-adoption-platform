const mongoose = require("mongoose");

// A request to visit and meet a pet, confirmed or declined by the shelter
const visitSchema = new mongoose.Schema(
  {
    pet: { type: mongoose.Schema.Types.ObjectId, ref: "Pet", required: true },
    visitor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requestedFor: { type: Date, required: [true, "Pick a date and time"] },
    note: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: ["requested", "confirmed", "declined", "cancelled", "completed"], default: "requested" },
    response: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

visitSchema.index({ visitor: 1, requestedFor: -1 });
visitSchema.index({ owner: 1, requestedFor: -1 });

module.exports = mongoose.model("Visit", visitSchema);
