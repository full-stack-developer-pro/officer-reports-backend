const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const sitesSchema = new Schema({
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Admin"
    },
    companyName: {
        type: String,
        default: ""
    },
    address1: {
        type: String,
        default: null
    },
    address2: {
        type: String,
        default: null
    },
    city: {
        type: String,
        default: null
    },
    state: {
        type: String,
        default: null
    },
    postalCode: {
        type: String,
        default: null
    },
    restrictSignInGeo: {
        type: Boolean,
        default: true
    },
    restrictSignInGeoMobile: {
        type: Boolean,
        default: true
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
    },
    parkingViolationTypeListId: {
        type: Number,
    },
    QBCustomerID: {
        type: Number,
    },
    QBModified: {
        type: Number,
    },
    geofenceRadius: {
        type: Number,
    },
    reportingEnabled: {
        type: Boolean,
    },
    tourTrackingEnabled: {
        type: Boolean
    },
    HIPAACompliant: {
        type: Boolean,
    },
    SRApprovalRequired: {
        type: Boolean,
        default: true
    },
    SREditable: {
        type: Boolean,
        default: true
    },
    geofenceCenter: {
        latitude: {
            type: Number,
        },
        longitude: {
            type: Number,
        },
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
    },
    clockInWindowAfter: { type: Number },
    clockInWindowBefore: { type: Number },
    clockOutWindowAfter: { type: Number },
    clockOutWindowBefore: { type: Number },
    checkClockIn: { type: Boolean },
    checkOTTScans: { type: Boolean },
    minimumScanCount: { type: Number },
    minimumStopsScanned: { type: Number },
    landline1: { type: String },
    landline2: { type: String },
    smsToSupervisor: { type: Boolean },
    sendGeoFenceAlert: { type: Boolean }
}, {
    timestamps: true
});

const Sites = mongoose.model('Site', sitesSchema);

module.exports = Sites;

