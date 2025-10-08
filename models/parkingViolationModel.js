const mongoose = require('mongoose');

const parkingSchema = new mongoose.Schema({
    afterTypeChange: {
        type: Boolean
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
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    detail: {
        type: String
    },
    fine: {
        type: String
    },
    licensePlateNumber: {
        type: String
    },
    location: {
        type: String
    },
    parkingViolationTypeId: {
        type: mongoose.Schema.ObjectId,
        ref: "Type"
    },
    typeIfOther: {
        type: String
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    vehicleColor: {
        type: String
    },
    vehicleMake: {
        type: String
    },
    vehicleModel: {
        type: String
    },
    vehicleTowed: {
        type: Boolean
    },
    vin: {
        type: String
    },
    violationNumber: {
        type: String
    },
    violatorFirstName: {
        type: String
    },
    violatorLastName: {
        type: String
    },
    activityType: {
        type: String,
        default: "Parking Violation"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    },
}, { timestamps: true });

const ParkingViolation = mongoose.model('ParkingViolation', parkingSchema);

module.exports = ParkingViolation;