const mongoose = require("mongoose");

const masterLeadActivitySchema = new mongoose.Schema(
    {
        masterLeadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MasterLead",
            required: true,
        },
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Officer",
        },
        adminName: {
            type: String,
            default: "Admin",
        },
        role: {
            type: String,
            default: "admin",
        },
        activity: {
            type: String,
            required: true,
        },
        details: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },
    },
    { timestamps: true }
);

const MasterLeadActivity = mongoose.model(
    "MasterLeadActivity",
    masterLeadActivitySchema
);

module.exports = MasterLeadActivity;
