const mongoose = require('mongoose');

const dailyActivitySchema = new mongoose.Schema({
    additionalNotes: {
        type: String
    },
    attachments: {
        type: Array
    },
    postItemsReceived: {
        type: String
    },
    postShift: {
        type: String
    },
    relievingOfficerFirstName: {
        type: String
    },
    relievingOfficerLastName: {
        type: String
    },
    specialInstructions: {
        type: String
    },
    observations: [{
        type: mongoose.Schema.ObjectId,
        ref: "Observation"
    }],
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
},
{timestamps:true},
);

const DailyActivityReport = mongoose.model('ActivityReport', dailyActivitySchema);

module.exports = DailyActivityReport;