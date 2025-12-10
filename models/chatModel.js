const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: "Officer" },
  to: { type: mongoose.Schema.Types.ObjectId, ref: "Officer" },
  message: String,
},
{ timestamps: true });

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;