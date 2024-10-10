const mongoose = require('mongoose');

const temperatureLogSchema = new mongoose.Schema({
    postShift: {
        type: String
    },
    typeIfOther: {
        type: String
    },
    equipmentTypeId: {
        type: mongoose.Schema.ObjectId,
        ref: "Type"
    },
    equipmentTypeName: {
        type: String,
    },
    equipmentId: {
        type: String,
    },
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    temperature: {
        type: Number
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
    browserLanguage: {
        type: String
    },
    siteHIPAACompliance: {
        type: Number
    },
    fuelLevel: {
        type: String,
    },
    humidity: {
        type: Number,
    },
    CO2Level: {
        type: String,
    },
    afterTypeChange: {
        type: String,
    },
    isRead: {
        type : Boolean,
        default: false
    },
    attachments: [
        {
            _id: { type: mongoose.Schema.Types.ObjectId, required: true }, 
            path: { type: String, required: true },
            url: { type: String, required: true }, 
            description: { type: String },  
            adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'Officer', required: true },
            uploadedDate: { type: String },
        }
    ],
}, { timestamps: true });

const TemperatureLog = mongoose.model('TemperatureLog', temperatureLogSchema);

module.exports = TemperatureLog;