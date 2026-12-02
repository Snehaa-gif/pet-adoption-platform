const mongoose = require("mongoose");

// submitted -> under_review -> (info_requested <-> under_review) -> meet_scheduled -> approved / rejected
// The adopter can withdraw at any time before a decision.
const STATUSES = ["submitted", "under_review", "info_requested", "meet_scheduled", "approved", "rejected", "withdrawn"];
const OPEN_STATUSES = ["submitted", "under_review", "info_requested", "meet_scheduled"];

const applicationSchema = new mongoose.Schema(
  {
    pet: { type: mongoose.Schema.Types.ObjectId, ref: "Pet", required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Shelter or foster parent who listed the pet
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: STATUSES, default: "submitted" },
    details: {
      homeType: { type: String, enum: ["house", "apartment", "farm", "other"], required: true },
      hasYard: { type: Boolean, default: false },
      hasChildren: { type: Boolean, default: false },
      otherPets: { type: String, trim: true, maxlength: 300 },
      experience: { type: String, trim: true, maxlength: 1000 },
      reason: { type: String, required: [true, "Tell the shelter why you'd like to adopt"], trim: true, maxlength: 2000 },
    },
    // Shelter asks for more information, adopter answers
    infoRequest: { type: String, trim: true, maxlength: 1000 },
    infoResponse: { type: String, trim: true, maxlength: 2000 },
    // Meet-and-greet
    meeting: {
      at: { type: Date },
      place: { type: String, trim: true, maxlength: 200 },
      note: { type: String, trim: true, maxlength: 500 },
    },
    decisionNote: { type: String, trim: true, maxlength: 1000 },
    // Every status change, newest last
    history: [
      {
        status: { type: String, enum: STATUSES },
        note: String,
        by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

applicationSchema.index({ applicant: 1, createdAt: -1 });
applicationSchema.index({ owner: 1, status: 1 });
applicationSchema.index({ pet: 1, status: 1 });

applicationSchema.statics.STATUSES = STATUSES;
applicationSchema.statics.OPEN_STATUSES = OPEN_STATUSES;

module.exports = mongoose.model("Application", applicationSchema);
