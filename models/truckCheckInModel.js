const mongoose = require('mongoose');

const truckCheckInSchema = new mongoose.Schema({
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    company: {
        type: String,
    },
    customerName: {
        type: String
    },
    deletedDate: {
        type: String,
        default: null
    },
    dockBayNumber: {
        type: String
    },
    inDate: {
        type: String
    },
    inDriver: {
        type: String
    },
    inNotes: {
        type: String
    },
    inSealNumber: {
        type: String
    },
    inTrailerNumber: {
        type: String
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    isOut: {
        type: Boolean,
        default: false
    },
    LPNumber: {
        type: String
    },
    logoMedium: {
        type: String
    },
    logoSmall: {
        type: String
    },
    outDate: {
        type: String,
        default: null
    },
    outDriver: {
        type: String,
        default: null
    },
    outNotes: {
        type: String,
        default: null
    },
    outOfficerFullName: {
        type: String,
        default: null
    },
    outSealNumber: {
        type: String,
        default: null
    },
    outTrailerNumber: {
        type: String,
        default: null
    },
    outUserId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer",
        default: null
    },
    siteName: {
        type: String,
    },
    timeZoneDisplayName: {
        type: String
    },
    timeZoneId: {
        type: Number
    },
    timeZoneName: {
        type: String
    },
    tractorNumber: {
        type: String
    },
    VIN: {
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
        default: "Truck Log"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    }
}, { timestamps: true });

const TruckCheckIn = mongoose.model('TruckCheckIn', truckCheckInSchema);

module.exports = TruckCheckIn;