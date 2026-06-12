const mongoose = require("mongoose");

const emailThreadSchema = new mongoose.Schema(
  {
    subject: String,

    participants: [String],

    threadKey: {
      type: String,
      unique: true,
      index: true,
    },

    lastMessageId: String,

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "EmailThread",
  emailThreadSchema
);