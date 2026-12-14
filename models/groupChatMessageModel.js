const mongoose = require("mongoose");

const groupChatMessageSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GroupChat",
      required: true,
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      required: true,
    },
    message: {
      type: String,
      trim: true,
    },
    file: {
      type: String,
    },
    readBy: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
    }],
  },
  { timestamps: true }
);

groupChatMessageSchema.index({ groupId: 1, createdAt: -1 });
groupChatMessageSchema.index({ groupId: 1, readBy: 1, from: 1 });

module.exports = mongoose.model("GroupChatMessage", groupChatMessageSchema);
