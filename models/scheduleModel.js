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
            lateNotified: { type: Boolean, default: false }
        },
    ],
},
    { timestamps: true },
);

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;