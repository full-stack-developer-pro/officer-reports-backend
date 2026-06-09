const mongoose = require("mongoose");

const emailMessageSchema = new mongoose.Schema({
  thread: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "EmailThread",
  },
  contextId: {
    type: mongoose.Schema.Types.ObjectId,
  },
  from: String,
  to: [String],
  subject: String,
  text: String,
  html: String,
  attachments: [
    {
      name: String,
      contentType: String,
      url: String,
    },
  ],
  direction: {
    type: String,
    enum: ["inbound", "outbound"],
  },
  messageId: {
    type: String,
    index: true,
  },
  inReplyTo: String,
  references: [String],
}, { timestamps: true });

const EmailMessage = mongoose.model("EmailMessage", emailMessageSchema);

module.exports = EmailMessage;