const mongoose = require("mongoose");

const groupChatSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      required: true,
    },
    members: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      required: true,
    }],
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

groupChatSchema.index({ members: 1, lastMessageAt: -1 });

module.exports = mongoose.model("GroupChat", groupChatSchema);
