const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    siteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site",
    },
    officerId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer",
    },
    from: {
        type: Date,
    },
    to: {
        type: Date,
    },
    sameTimeForAllDays: {
        type: Boolean,
    },
    differentTimeForDays: {
        type: Boolean,
    },
    dates: [
        {
            date: { type: Date },
            day: { type: String },
            startDateTime: { type: Date },
            endDateTime: { type: Date }
        },
    ],
},
    { timestamps: true },
);

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;
