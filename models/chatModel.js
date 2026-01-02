const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "Officer" },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "Officer" },
  message: String,
  file: {
    type: String,
  },
  type: {
    type: String,
    enum: ['text', 'file'],
    default: 'text'
  },
  isRead: { type: Boolean, default: false },
},
  { timestamps: true });

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;