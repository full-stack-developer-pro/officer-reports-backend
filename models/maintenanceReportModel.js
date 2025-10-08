const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const maintenanceReportSchema = new Schema({
    afterTypeChange: {
        type: Boolean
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
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    details: {
        type: String
    },
    emailClient: {
        type: Boolean
    },
    maintenanceTypeId: {
        type: mongoose.Schema.ObjectId,
        ref: "Type"
    },
    notification: {
        type: String
    },
    typeIfOther: {
        type: String
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    activityType: {
        type: String,
        default: "Maintenance Request"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    }
},
    { timestamps: true }
);

const MaintenanceReport = mongoose.model('MaintenanceReport', maintenanceReportSchema);
module.exports = MaintenanceReport;