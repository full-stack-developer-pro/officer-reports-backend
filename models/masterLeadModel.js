const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema(
    {
        address: {
            type: String,
        },
        city: {
            type: String,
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
    },
    { _id: true }
);

const masterLeadSchema = new mongoose.Schema(
    {
        reason: {
            type: String,
        },
        describe: {
            type: String,
        },
        isClosed: {
            type: Boolean,
        },
        companyName: {
            type: String,
        },
        website: {
            type: String,
        },
        numberOfLocations: {
            type: Number,
            default: 0,
        },
        locations: [locationSchema],
        // Retained for backward compatibility with single-location records / primary location
        address: {
            type: String,
        },
        city: {
            type: String,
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
        isArchived: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

// Auto-sync numberOfLocations and fallback root fields
masterLeadSchema.pre("save", function (next) {
    if (Array.isArray(this.locations) && this.locations.length > 0) {
        if (!this.numberOfLocations || this.numberOfLocations === 0) {
            this.numberOfLocations = this.locations.length;
        }
        const primary = this.locations[0];
        if (!this.address && primary.address) this.address = primary.address;
        if (!this.city && primary.city) this.city = primary.city;
        if (!this.contactInformation?.contactName && primary.contactInformation) {
            this.contactInformation = primary.contactInformation;
        }
        if (!this.secondaryContact?.contactName && primary.secondaryContact) {
            this.secondaryContact = primary.secondaryContact;
        }
    } else if (this.address || this.city || this.contactInformation?.contactName || this.secondaryContact?.contactName) {
        if (!this.locations || this.locations.length === 0) {
            this.locations = [
                {
                    address: this.address,
                    city: this.city,
                    contactInformation: this.contactInformation,
                    secondaryContact: this.secondaryContact,
                },
            ];
            if (!this.numberOfLocations || this.numberOfLocations === 0) {
                this.numberOfLocations = 1;
            }
        }
    }
    next();
});

const MasterLead = mongoose.model("MasterLead", masterLeadSchema);

module.exports = MasterLead;
