const mongoose = require("mongoose");
const crypto = require("crypto");

const emailThreadSchema = new mongoose.Schema(
  {
    subject: String,
    participants: [String],
    contextId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    contextModel: {
      type: String,
      enum: ["Officer", "Quote", "Job", "Individual"],
    },
    threadKey: {
      type: String,
      unique: true,
      index: true,
      default: () => crypto.randomUUID(),
    },
    lastMessageId: String,
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmailThread", emailThreadSchema);