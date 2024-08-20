const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    siteId: {
        type: mongoose.Schema.ObjectId,
        ref : "Site",
        required: true
    },
    officerId: {
        type: mongoose.Schema.ObjectId,
        ref : "Officer",
        required: true
    },
    from: {
        type: String,
    },
    to: {
        type: String,
    },
    timezone: {
        type: String,
    },
    body: {
        type: String,
    },
    dates: [{
        type: String 
    }]
},
{timestamps:true},
);

const Schedule = mongoose.model('Schedule', scheduleSchema);

module.exports = Schedule;
