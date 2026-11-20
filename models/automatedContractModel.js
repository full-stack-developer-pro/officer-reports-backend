const mongoose = require("mongoose");

const automatedContractSchema = new mongoose.Schema(
    {
        oldPdf: {
            type: String,
            trim: true,
        },
        paymentPdf: {
            type: String,
            trim: true,
        },
        clientSignedPaymentPdf: {
            type: Boolean,
            default: false,
        },
        signedPaymentDate: {
            type: Date,
        },
        signedPdf: {
            type: String,
            trim: true,
        },
        recipients: {
            type: [String],
            default: [],
        },
        clientSigned: {
            type: Boolean,
            default: false,
        },
        signedDate: {
            type: Date,
        },
        includePaymentPages: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("AutomatedContract", automatedContractSchema);
