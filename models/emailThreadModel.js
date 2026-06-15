const mongoose = require("mongoose");
const crypto = require("crypto");

const emailThreadSchema = new mongoose.Schema(
  {
    subject: String,
    participants: [String],
    contextId: mongoose.Schema.Types.ObjectId,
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