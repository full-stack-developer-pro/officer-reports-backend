const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        message: { type: String, required: true },
        type: {
            type: String,
            enum: [
                "document_expiry",
                "site_visit",
                "late_officer",
                "officer_document_cycle",
                "tool_expiry",
                "officer_left_site",
                "clock_in",
                "clock_out",
                "incident_report",
                "vacation_request",
                "clockout_missed",
                "break_alert",
                "hourly_report",
                "daily_activity_report",
                "insurance_expiry",
                "site_memo",
                "post_order",
                "quote_request",
                "job_request",
                "reminder"
            ],
            required: true
        },
        officerId: { type: mongoose.Schema.Types.ObjectId, ref: "Officer", default: null },
        siteId: { type: mongoose.Schema.Types.ObjectId, ref: "Site", default: null },
        toolId: { type: mongoose.Schema.Types.ObjectId, ref: "Tool", default: null },
        quoteFormId: { type: mongoose.Schema.Types.ObjectId, ref: "QuoteForm", default: null },
        contextId: { type: mongoose.Schema.Types.ObjectId, default: null },
        contextModel: {
            type: String,
            enum: ["PhoneCall", "EmailEnquiry", "OpenEmail", "SentEmail"],
            default: null,
        },
        isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);