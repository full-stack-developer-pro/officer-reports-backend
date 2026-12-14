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
      enum: ["Officer", "Quote", "Job", "Individual", "JobIndividual", "QuoteIndividual", "MasterLead"],
    },
    notificationLinkType: {
      type: String,
      enum: ["Officer", "Client", "Individual", "Quote", "Job", "PhoneCall", "EmailEnquiry", "OpenEmail", "SentEmail", "JobIndividual", "QuoteIndividual", "MasterLead"],
    },
    from: String,
    to: [String],
    cc: [String],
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

emailMessageSchema.index({ createdAt: -1 });
emailMessageSchema.index({ direction: 1, createdAt: -1 });
emailMessageSchema.index({ contextId: 1, createdAt: -1 });
emailMessageSchema.index({ thread: 1, createdAt: -1 });

module.exports = mongoose.model("EmailMessage", emailMessageSchema);