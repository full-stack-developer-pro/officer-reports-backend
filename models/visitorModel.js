const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
    LPNumber: {
        type: String,
    },
    afterTypeChange: {
        type: Boolean,
        default: true
    },
    badgeNumber: {
        type: String,
    },
    visitorName: {
        type: String,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },
    visitorIdTypeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Type"
    },
    company: {
        type: String,
    },
    temperature: {
        type: Number,
    },
    destination: {
        type: String,
    },
    faceCovering: {
        type: String,
    },
    inNotes: {
        type: String,
    },
    typeIfOther: {
        type: String,
    },
    isCheckOut: {
        type: Boolean,
        default: false
    },
    outNotes: {
        type: String,
        default: null
    },
    outDate: {
        type: String,
    },
    inDate: {
        type: String,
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
        default: "Visitor Report"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    }
}, { timestamps: true });

const Visitor = mongoose.model('Visitor', visitorSchema);

module.exports = Visitor;

