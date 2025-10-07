const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const sitesSchema = new Schema({
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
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
    },
    restrictSignInGeoMobile: {
        type: Boolean,
    },
    DARApprovalRequired: {
        type: Boolean,
    },
    DAREditable: {
        type: Boolean,
    },
    DAREmail: {
        type: Boolean,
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
    },
    IREditable: {
        type: Boolean,
    },
    payrollEnabled: {
        type: Boolean,
    },
    incidentEnabled: {
        type: Boolean,
    },
    incidentEditable: {
        type: Boolean,
    },
    dailyActivityEnabled: {
        type: Boolean,
    },
    dailyActivityEditable: {
        type: Boolean,
    },
    dailyActivityEmail: {
        type: Boolean,
    },
    fieldInspectionEnabled: {
        type: Boolean,
    },
    fieldInspectionEditable: {
        type: Boolean,
    },
    tourStopScansEmail: {
        type: Boolean,
    },
    tourException: {
        type: Boolean,
    },
    landlineOnly: {
        type: Boolean,
    },
    checkTourTrackerScanActivity: {
        type: Boolean,
    },
    checkForClockIn: {
        type: Boolean,
    },
    checkForClockOut: {
        type: Boolean,
    },
    tourTrackingEnabled: {
        type: Boolean,
    },
    emailSendingDuration: {
        type: String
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
    },
    SREditable: {
        type: Boolean,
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
    siteVisited: {
        type: Boolean,
        default: false
    },
    lastSiteVisitDate: {
        type: Date,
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
    sendGeoFenceAlert: { type: Boolean },
    clientContact: {
        type: String,
        default: null
    },
    clientPhone: {
        type: String,
        default: null
    },
    maintenance: {
        type: String,
        default: null
    },
    maintenancePhone: {
        type: String,
        default: null
    },
    phoneNo: {
        type: String,
        default: null
    },
    policeContact: {
        type: String,
        default: null
    },
    policePhone: {
        type: String,
        default: null
    },
    postOrderComments: {
        type: String,
        default: null
    },
    towingContact: {
        type: String,
        default: null
    },
    towingPhone: {
        type: String,
        default: null
    },
}, {
    timestamps: true
});

const Sites = mongoose.model('Site', sitesSchema);

module.exports = Sites;


