const mongoose = require("mongoose");

const siteMemoSignatureSchema = new mongoose.Schema(
  {
    memoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SiteMemoContent",
      required: true,
    },
    siteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true,
    },
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      required: true,
    },
    signature: {
      type: String,
      required: true,
    },
    isSigned: {
      type: Boolean,
      default: true,
    },
    signedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

siteMemoSignatureSchema.index({ memoId: 1, officerId: 1 }, { unique: true });

module.exports = mongoose.model("SiteMemoSignature", siteMemoSignatureSchema);
