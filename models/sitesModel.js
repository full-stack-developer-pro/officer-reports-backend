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
    blockedOfficers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    }],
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
    payrollEnabled: {
        type: Boolean,
    },
    emailSendingDuration: {
        type: String,
    },
    memoContent: {
        type: String,
    },
    IREmailEnabled: { // Incident Report
        type: Boolean,
    },
    DAREmailEnabled: { // Daily Activity Report
        type: Boolean,
    },
    hourlyReportEmailEnabled: { // Hourly Report
        type: Boolean,
    },
    FIREmailEnabled: { // Field Inspection Report
        type: Boolean,
    },
    MREmailEnabled: { // Maintenance Report
        type: Boolean,
    },
    TSREmailEnabled: { // Tour Stop Report
        type: Boolean,
    },
    PVREmailEnabled: { // Parking Violation Report
        type: Boolean,
    },
    TLREmailEnabled: { // Truck Log Report
        type: Boolean,
    },
    TCREmailEnabled: { // Temperature Check In Report
        type: Boolean,
    },
    VCREmailEnabled: { // Visitor Check In Report
        type: Boolean,
    },
    POLREmailEnabled: { // Pass On Log Report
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
    assignedSupervisor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    }],
    isTemporary: {
        type: Boolean,
    },
    isActive: {
        type: Boolean,
        default: true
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
    geofenceRadius: {
        type: Number,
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
    startDateTime: {
        type: Date,
        default: null
    },
    isSubContractorSite: {
        type: Boolean,
        default: false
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
    isMultipleShifts: {
        type: Boolean,
        default: false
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
    image: {
        type: Object,
        default: null
    },
    excludeLunchBreakFromTimesheet: {
        type: Boolean,
        default: false
    },
    sitePost: [{
        type: String,
    }],
    equipments: [{
        type: String,
    }],
    scheduleRequirements: [
        {
            startDate: { type: Date, default: null },
            endDate: { type: Date, default: null },
            isOngoing: { type: Boolean, default: false },
            rules: [
                {
                    days: [{ type: String }],
                    shifts: [
                        {
                            startTime: { type: String },
                            endTime: { type: String },
                            officersRequired: { type: Number, default: 1, min: 1 },
                        },
                    ],
                },
            ],
        },
    ],
}, {
    timestamps: true
});

const Sites = mongoose.model('Site', sitesSchema);

module.exports = Sites;

