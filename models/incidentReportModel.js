const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const incidentReportSchema = new Schema({
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client"
    },
    afterTypeChange: {
        type: String
    },
    fireTruckNumber: {
        type: String,
    },
    ambulanceNumber: {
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
        type: mongoose.Schema.Types.ObjectId,
        ref: "Type"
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
        type: String,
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
    activityType: {
        type: String,
        default: "Incedent Report"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    }
}, {
    timestamps: true
});

const IncidentReport = mongoose.model('IncidentReport', incidentReportSchema);

module.exports = IncidentReport;