const mongoose = require('mongoose');

const dailyActivitySchema = new mongoose.Schema({
    additionalNotes: {
        type: String
    },
    postItemsReceived: {
        type: String
    },
    postShift: {
        type: String
    },
    relievingOfficerFirstName: {
        type: String
    },
    relievingOfficerLastName: {
        type: String
    },
    specialInstructions: {
        type: String
    },
    observations: [{
        observationTypeId: {
            type: mongoose.Schema.ObjectId,
            ref: "Type"
        },
        comment: {
            type: String
        }
    }],
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    isApproved: {
        type: String,
        default: "N/A"
    },
    visibleToClientSite: {
        type: String,
        default: "yes"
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
    activityType: {
        type: String,
        default: "Daily Activity Report"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    }
},
    { timestamps: true },
);

const DailyActivityReport = mongoose.model('ActivityReport', dailyActivitySchema);

module.exports = DailyActivityReport;