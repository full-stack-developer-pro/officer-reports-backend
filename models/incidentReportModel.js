const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const incidentReportSchema = new Schema({
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    afterTypeChange: {
        type: String
    },
    attachments: {
        type: Array,
    },
    fireTruckNumber: {
        type: String,
    },
    fromMain: {
        type: Boolean,
    },
    incidentDate: {
        type: String,
    },
    incidentDetails: {
        type: String,
    },
    incidentLocation: {
        type: String,
    },
    incidentOtherType: {
        type: String,
    },
    incidentReportNumber: {
        type: String,
    },
    incidentSummary: {
        type: String,
    },
    incidentTypeId: {
        type: String,
    },
    officerActions: {
        type: String,
    },
    policeCalled: {
        type: Boolean,
    },
    policeInfo: {
        type: String,
    },
    suspectContactInfo: {
        type: String,
    },
    suspectNames: {
        type: String,
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    victimContactInfo: {
        type: String
    },
    victimName: {
        type : String,
    },
    whyPoliceNotCalled: {
        type: String
    },
    witnessContactInfo: {
        type: String
    },
    witnessNames: {
        type: String,
    },
    isApproved: {
        type: String,
        default: "N/A"
    },
}, {
    timestamps: true
});

const IncidentReport = mongoose.model('IncidentReport', incidentReportSchema);

module.exports = IncidentReport;