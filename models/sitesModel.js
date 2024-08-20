const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const sitesSchema = new Schema({
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    companyName: {
        type: String,
        default: ""
    },
    DARApprovalRequired: {
        type: Boolean,
        default: false
    },
    DAREmail: {
        type: Boolean,
        default: false
    },
    displayName: {
        type: String,
        default: ""
    },
    equipmentTypeListId: {
        type: Number,
    },
    geofenceDefinition: {
        type: String,
    },
    geofenceTypeId: {
        type: Number,
    },
    IRApprovalRequired: {
        type: Boolean,
        default: false
    },
    incidentTypeListId: {
        type: String,
    },
    maintenanceTypeListId: {
        type: Number,
    },
    OTTEnabled: {
        type: Boolean,
        default: true
    },
    observationTypeListId: {
        type: Number,
        required: true
    },
    parkingViolationTypeListId: {
        type: Number,
        required: true
    },
    QBCustomerID: {
        type: Number,
    },
    QBModified: {
        type: Number,
    },
    radiusMeters: {
        type: Number,
    },
    reportingEnabled: {
        type: Boolean,
        default: true
    },
    SRApprovalRequired: {
        type: Boolean,
        default: true
    },
    SREditable: {
        type: Boolean,
        default: true
    },
    siteLatitude: {
        type: Number,
    },
    siteLongitude: {
        type: Number,
    },
    siteName: {
        type: String,
    },
    startingAddress: {
        type: String,
    },
    timeZoneId: {
        type: Number,
    },
    timeZoneName: {
        type: String,
        default: ""
    },
    tourExceptionEmail: {
        type: Boolean,
        default: false
    },
    tourStopEmail: {
        type: Boolean,
        default: false
    },
    tourStopTimeToSendDaily: {
        type: Date,
    },
    visitorIdTypeListId: {
        type: Number,
    }
}, {
    timestamps: true
});

const Sites = mongoose.model('Site', sitesSchema);

module.exports = Sites;
