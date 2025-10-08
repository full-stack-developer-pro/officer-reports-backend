const mongoose = require('mongoose');

const passOnLogSchema = new mongoose.Schema({
    postShift: {
        type: String
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    note: {
        type: String
    },
    userName: {
        type: String
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedDate: {
        type: String,
        default: null
    },
    officerFullName: {
        type: String
    },
    siteName: {
        type: String
    },
    clientName: {
        type: String
    },
    timeZoneId: {
        type: String
    },
    timeZoneName: {
        type: String
    },
    timeZoneDisplayName: {
        type: String
    },
    logoSmall: {
        type: String
    },
    logoMedium: {
        type: String
    },
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Admin"
    },
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    browserLanguage: {
        type: String
    },
    siteHIPAACompliance: {
        type: Number
    },
    attachments: [
        {
            _id: { type: mongoose.Schema.Types.ObjectId },
            path: { type: String },
            url: { type: String },
            description: { type: String },
            userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Officer' },
            uploadedDate: { type: String },
        }
    ],
    isRead: {
        type: Boolean,
        default: false
    },
    activityType: {
        type: String,
        default: "Pass On Log"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    },
}, { timestamps: true });

const PassOnLog = mongoose.model('PassOnLog', passOnLogSchema);

module.exports = PassOnLog;

