const mongoose = require("mongoose");
const crypto = require("crypto");

const emailThreadSchema = new mongoose.Schema(
  {
    subject: String,
    participants: [String],
    cc: [String],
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