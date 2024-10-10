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
    attachments: {
        type: Array
    },
    isRead: {
        type : Boolean,
        default: false
    }
}, { timestamps: true });

const PassOnLog = mongoose.model('PassOnLog', passOnLogSchema);

module.exports = PassOnLog;

