const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    companyName: {
        type: String,
    },
    address: {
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
    status: {
        type: String,
    },
    attachments: {
        type: [String],
    }
}, { timestamps: true });

const Contact = mongoose.model('Contact', contactSchema);

module.exports = Contact;