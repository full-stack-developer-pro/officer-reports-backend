const mongoose = require("mongoose");

const revisionHistorySchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    files: [
      {
        path: { type: String },
        url: { type: String },
        originalname: { type: String },
        mimetype: { type: String },
        size: { type: Number },
        public_id: { type: String },
        uploadedDate: { type: Date, default: Date.now },
      },
    ],
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    resubmissionNote: {
      type: String,
      default: null,
    },
    review: {
      status: {
        type: String,
        enum: ["pending", "approved", "rejected", "needs_modification"],
      },
      reason: {
        type: String,
        default: null,
      },
      comments: {
        type: String,
        default: null,
      },
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer",
        default: null,
      },
      reviewedAt: {
        type: Date,
        default: null,
      },
    },
  },
  { _id: true, timestamps: false }
);

const teamMemberActivitySchema = new mongoose.Schema(
  {
    teamMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    files: [
      {
        path: { type: String },
        url: { type: String },
        originalname: { type: String },
        mimetype: { type: String },
        size: { type: Number },
        public_id: { type: String },
        uploadedDate: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "needs_modification"],
      default: "pending",
    },
    reason: {
      type: String,
      default: null,
      trim: true,
    },
    comments: {
      type: String,
      default: null,
      trim: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    resubmissionCount: {
      type: Number,
      default: 0,
    },
    latestResubmissionNote: {
      type: String,
      default: null,
      trim: true,
    },
    history: [revisionHistorySchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("TeamMemberActivity", teamMemberActivitySchema);
