const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    postItem: {
        type: String,
    },
    instruction: {
        type: String,
    },
    clientId: {
        type: mongoose.Schema.ObjectId,
        ref: "Client",
    },
    siteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site",
    },
    officerId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer",
    },
    absentOfficerId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer",
        default: null
    },
    vacationId: {
        type: mongoose.Schema.ObjectId,
        ref: "Vacation",
    },
    callOff: {
        type: Boolean,
        default: false
    },
    isOfficerDeleted: {
        type: Boolean,
        default: false
    },
    from: {
        type: Date,
    },
    to: {
        type: Date,
    },
    dates: [
        {
            date: { type: Date },
            day: { type: String },
            startDateTime: { type: Date },
            endDateTime: { type: Date },
            lateNotified: { type: Boolean, default: false },
            breakNotified: { type: Boolean, default: false },
            lunchNotified: { type: Boolean, default: false },
            hourlyReportNotified: { type: Boolean, default: false },
            darReportNotified: { type: Boolean, default: false },
            clockOutNotified: { type: Boolean, default: false },
            clockOutNotifiedToOfficer: { type: Boolean, default: false },
            createdAt: { type: Date, default: Date.now }
        },
    ],
    status: {
        type: Boolean,
        default: true
    }
},
    { timestamps: true },
);

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;