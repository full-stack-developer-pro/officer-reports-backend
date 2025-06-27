const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    siteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site",
        required: true
    },
    officerId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer",
        required: true
    },
    from: {
        type: Date,
    },
    to: {
        type: Date,
    },
    body: {
        type: String,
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
            startTime: { type: String },
            endTime: { type: String },
        },
    ],
},
    { timestamps: true },
);

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;
