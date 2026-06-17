const mongoose = require("mongoose");

const emailMessageSchema = new mongoose.Schema(
  {
    thread: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EmailThread",
      required: true,
    },
    contextId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    contextModel: {
      type: String,
      enum: ["Officer", "Quote", "Job", "Individual"],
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
      required: true,
    },
    messageId: {
      type: String,
      index: true,
      unique: true,
      sparse: true,
    },
    inReplyTo: String,
    references: [String],
    raw: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

module.exports = mongoose.model("EmailMessage", emailMessageSchema);