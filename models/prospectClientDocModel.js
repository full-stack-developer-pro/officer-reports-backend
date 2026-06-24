const mongoose = require("mongoose");

const prospectClientDocSchema = new mongoose.Schema(
    {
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
    { timestamps: true }
);

const ProspectClientDoc = mongoose.model("ProspectClientDoc", prospectClientDocSchema);

module.exports = ProspectClientDoc;
