const mongoose = require("mongoose");

const masterLeadSchema = new mongoose.Schema(
    {
        companyName: {
            type: String,
        },
        address: {
            type: String,
        },
        city: {
            type: String,
        },
        website: {
            type: String,
        },
        numberOfLocations: {
            type: Number,
            default: 0,
        },
        contactInformation: {
            contactName: { type: String },
            jobTitle: { type: String },
            email: { type: String },
            phone: { type: String },
        },
        secondaryContact: {
            contactName: { type: String },
            jobTitle: { type: String },
            email: { type: String },
            phone: { type: String },
        },
        leadSource: {
            type: String,
        },
        sourceDetail: {
            type: String,
        },
        industryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Industry",
        },
        industryServiceCategoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "IndustryServiceCategory",
        },
        marketingStatus: {
            type: String,
            enum: [
                "New Prospect",
                "Campaign Ready",
                "Outreach Sent",
                "Follow-Up",
                "Replied",
                "Qualified",
                "Unsubscribed / Not Interested",
            ],
            default: "New Prospect",
        },
        salesStatus: {
            type: String,
            enum: [
                "New Opportunity",
                "Contacted",
                "Requirements Collected",
                "Quote Requested",
                "Quote Sent",
                "Follow-Up",
                "Won / Lost / Future Opportunity",
            ],
            default: "New Opportunity",
        },
    },
    { timestamps: true }
);

const MasterLead = mongoose.model("MasterLead", masterLeadSchema);

module.exports = MasterLead;
