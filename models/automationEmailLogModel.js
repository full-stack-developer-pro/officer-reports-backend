const mongoose = require("mongoose");

const AutomationEmailLogSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["lunch", "break", "hourly-report", "dar-report", "client-start-date-reminder"],
        required: true,
    },
    recipient: {
        type: String,
        required: true,
    },
    officerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer",
        default: null,
    },
    siteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site",
        default: null,
    },
    subject: {
        type: String,
    },
    content: {
        type: String,
    },
    status: {
        type: String,
        enum: ["success", "failed"],
        default: "success",
    },
    errorMessage: {
        type: String,
        default: null,
    },
    sentAt: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

AutomationEmailLogSchema.index({ type: 1, sentAt: -1 });
AutomationEmailLogSchema.index({ officerId: 1, sentAt: -1 });

const AutomationEmailLogModel = mongoose.model("AutomationEmailLog", AutomationEmailLogSchema);

module.exports = AutomationEmailLogModel;
