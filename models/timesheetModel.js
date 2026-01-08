const mongoose = require("mongoose");

const timeSheetSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },
    clockInOutId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ClockInOut"
    },
    clockIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "ClockInOut"
    }],
    comment: {
        type: String,
    },
    startDateTime: {
        type: String
    },
    endDateTime: {
        type: String
    },
    totalHours: {
        type: String
    },
    officerApproval: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending'
    },
},
    { timestamps: true },
);

const TimeSheet = mongoose.model('TimeSheet', timeSheetSchema);

module.exports = TimeSheet;
