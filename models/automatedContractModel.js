const mongoose = require("mongoose");

const automatedContractSchema = new mongoose.Schema(
    {
        oldPdf: {
            type: String,
            trim: true,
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
    },
    { timestamps: true }
);

module.exports = mongoose.model("AutomatedContract", automatedContractSchema);
