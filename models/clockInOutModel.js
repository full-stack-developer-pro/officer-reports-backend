const mongoose = require("mongoose");

const clockInOutSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },
    inDate: {
        type: Date,
    },
    outDate: {
        type: Date,
        default: null
    },
    inDateLocal: {
        type: Date,
        default: null
    },
    outDateLocal: {
        type: Date,
        default: null
    },
    isComplete: {
        type: Boolean,  
    },
    minutesBetween: {
        type: Number,
    },
},
{timestamps:true},
);

const ClockInOut = mongoose.model('ClockInOut', clockInOutSchema);

module.exports = ClockInOut;
