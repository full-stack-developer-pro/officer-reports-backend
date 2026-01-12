const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    companyName: {
        type: String,
    },
    industryCategory: {
        type: String,
    },
    subCategory: {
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
    yearsInBusiness: {
        type: String,
    },
    contactName: {
        type: String,
    },
    jobTitle: {
        type: String,
    },
    phoneNumber: {
        type: String,
    },
    email: {
        type: String,
    },
    department: {
        type: String,
    },
    guardType: {
        type: String,
    },
    hours: {
        type: String,
    },
    patrolOrStandingPost: {
        type: String,
    },
    temporaryOrPermanent: {
        type: String,
    },
    startDate: {
        type: String,
    },
    siteRiskLevel: {
        type: String,
    },
    leadSource: {
        type: String,
    },
    outreachAttempts: {
        type: String,
    },
    meetingDate: {
        type: String,
    },
    proposalSent: {
        type: Boolean,
    },
    decisionMakerIdentified: {
        type: Boolean,
    },
    status: {
        type: String,
    },
    relationshipHistory: {
        type: String,
    },
    pricingDiscussed: {
        type: String,
    },
    competitorsMentioned: {
        type: String,
    },
    attachments: {
        contracts: [String],
        ndas: [String],
        postOrders: [String],
        photos: [String],
        complianceDocs: [String]
    }
}, { timestamps: true });

const Contact = mongoose.model('Contact', contactSchema);

module.exports = Contact;