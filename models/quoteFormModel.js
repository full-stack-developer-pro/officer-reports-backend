const mongoose = require("mongoose");

const quoteFormSchema = new mongoose.Schema({
    name: {
        type: String,
    },
    reason: {
        type: String,
    },
    describe: {
        type: String,
    },
    isClosed: {
        type: Boolean,
    },
    phoneNumber: {
        type: String,
    },
    company: {
        type: String,
    },
    email: {
        type: String,
    },
    location: {
        type: String,
    },
    selectService: {
        type: String,
    },
    guardNeeds: {
        type: String,
    },
    startDate: {
        type: String,
    },
    endDate: {
        type: String,
    },
    startTime: {
        type: String,
    },
    endTime: {
        type: String,
    },
    url: {
        type: String,
    },
    notes: {
        type: String,
    },
    followUpBy: {
        type: mongoose.Schema.ObjectId,
        ref: "FollowUpNames",
    },
    contactPersons: [{
        name: String,
        email: String,
        phone: String,
    }],
    followUpType: {
        type: String,
        enum: ["call", "email", "others"],
    },
    followUpOthersText: {
        type: String,
    },
    status: {
        type: String,
        enum: ["followUpNeeded", "followUpAdded"],
        default: "followUpNeeded",
    },
    isArchived: {
        type: Boolean,
        default: false,
    },
    type: {
        type: String,
        enum: ["quote", "job"],
        default: "quote",
    },
    reminderTime: {
        type: String,
        default: null
    },
    reminderDuration: {
        type: String,
        enum: ["once", "everyday", "once_a_week", "twice_a_week", "once_a_month", "twice_a_month", "none"],
        default: "none"
    },
    reminderComment: {
        type: String,
    },
    reminderStatus: {
        type: Boolean,
        default: true
    },
    lastReminderSentAt: {
        type: Date,
        default: null
    },
    prospectClientDocDetails: {
        date: { type: String },
        companyName: { type: String },
        contactName: { type: String },
        title: { type: String },
        phone: { type: String },
        email: { type: String },
        serviceAddress: { type: String },
        city: { type: String },
        zipCode: { type: String },
        typeOfBusiness: { type: String },
        leadSource: { type: String },

        serviceTypeUnarmed: { type: Boolean, default: false },
        serviceTypeArmed: { type: Boolean, default: false },
        serviceTypePatrol: { type: Boolean, default: false },
        serviceTypeFireWatch: { type: Boolean, default: false },
        serviceTypeEventSecurity: { type: Boolean, default: false },

        numberofGuardsNeeded: { type: String },
        startDate: { type: String },
        daysNeeded: { type: String },
        hoursPerDay: { type: String },
        shiftTimesFrom: { type: String },
        shiftTimesTo: { type: String },

        siteConditionIndoor: { type: Boolean, default: false },
        siteConditionOutdoor: { type: Boolean, default: false },
        siteConditionBoth: { type: Boolean, default: false },

        parkingAvailableYes: { type: Boolean, default: false },
        parkingAvailableNo: { type: Boolean, default: false },
        restroomAccessYes: { type: Boolean, default: false },
        restroomAccessNo: { type: Boolean, default: false },
        guardStationAvailableYes: { type: Boolean, default: false },
        guardStationAvailableNo: { type: Boolean, default: false },

        dutyAccessControl: { type: Boolean, default: false },
        dutyVisitorManagement: { type: Boolean, default: false },
        dutyFootPatrol: { type: Boolean, default: false },
        dutyVehiclePatrol: { type: Boolean, default: false },
        dutyLockUnlock: { type: Boolean, default: false },
        dutyMonitorCameras: { type: Boolean, default: false },
        dutyIncidentReports: { type: Boolean, default: false },
        dutyDailyActivityReports: { type: Boolean, default: false },
        dutyCustomerService: { type: Boolean, default: false },
        dutyResidentAssistance: { type: Boolean, default: false },
        dutyFirewatchLog: { type: Boolean, default: false },
        otherDuties: { type: String },

        currentSecurityProvider: { type: String },
        currentRate: { type: String },
        reasonForSeekingSecurity: { type: String },

        researchWebsiteReviewed: { type: Boolean, default: false },
        researchGoogleMapsReviewed: { type: Boolean, default: false },
        researchBusinessTypeIdentified: { type: Boolean, default: false },
        researchRiskLevelAssessed: { type: Boolean, default: false },
        businessTypeIdentified: { type: String },
        notes: { type: String },

        checklistServiceAddressConfirmed: { type: Boolean, default: false },
        checklistHoursConfirmed: { type: Boolean, default: false },
        checklistDutiesConfirmed: { type: Boolean, default: false },
        checklistNumberofGuardsConfirmed: { type: Boolean, default: false },
        checklistBusinessTypeConfirmed: { type: Boolean, default: false },
        checklistResearchCompleted: { type: Boolean, default: false },
        checklistDecisionMakerIdentified: { type: Boolean, default: false },

        salesRepresentative: { type: String },
        checklistDate: { type: String },
    },
},
    { timestamps: true }
);

const QuoteForm = mongoose.model("QuoteForm", quoteFormSchema);

module.exports = QuoteForm;