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
    DAREditable: {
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
    IREditable: {
        type: Boolean,
        default: false
    },
    payrollEnabled: {
        type: Boolean,
        default: false
    },
    incidentEnabled: {
        type: Boolean,
        default: false
    },
    incidentEditable: {
        type: Boolean,
        default: false
    },
    dailyActivityEnabled: {
        type: Boolean,
        default: false
    },
    dailyActivityEditable: {
        type: Boolean,
        default: false
    },
    dailyActivityEmail: {
        type: Boolean,
        default: false
    },
    fieldInspectionEnabled: {
        type: Boolean,
        default: false
    },
    fieldInspectionEditable: {
        type: Boolean,
        default: false
    },
    tourStopScansEmail: {
        type: Boolean,
        default: false
    },
    tourException: {
        type: Boolean,
        default: false
    },
    landlineOnly: {
        type: Boolean,
        default: false
    },
    checkTourTrackerScanActivity: {
        type: Boolean,
        default: false
    },
    checkForClockIn: {
        type: Boolean,
        default: false
    },
    checkForClockOut: {
        type: Boolean,
        default: false
    },
    tourTrackingEnabled: {
        type: Boolean,
        default: false
    },
    assignedSupervisor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    }],
    incidentTypeListId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListType"
    },
    maintenanceTypeListId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListType"
    },
    equipmentTypeListId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListType"
    },
    OTTEnabled: {
        type: Boolean,
        default: true
    },
    observationTypeListId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListType"
    },
    parkingViolationTypeListId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListType"
    },
    visitorIdTypeListId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListType"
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
    schedulingEnabled: {
        type: Boolean,
        default: true,
    },
    HIPAACompliant: {
        type: Boolean,
    },
    siteRequireHIPAACompliance: {
        type: Number,
    },
    SRApprovalRequired: {
        type: Boolean,
        default: false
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
    tourStopTimeToSendDaily: {
        type: String,
    },
    clockInWindowAfter: { type: Number },
    clockInWindowBefore: { type: Number },
    clockOutWindowAfter: { type: Number },
    clockOutWindowBefore: { type: Number },
    scansCheckInterval: { type: Number },
    minimumScanCount: { type: Number },
    minimumStopsScanned: { type: Number },
    landline1: { type: String },
    landline2: { type: String },
    phoneClockInOutOnly: {
        type: Boolean,
        default: false
    },
    smsToSupervisor: { type: Boolean },
    sendGeoFenceAlert: { type: Boolean }
}, {
    timestamps: true
});

const Sites = mongoose.model('Site', sitesSchema);

module.exports = Sites;


