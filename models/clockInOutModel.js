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
        type: String,
    },
    outDate: {
        type: String,
        default: null
    },
    inDateLocal: {
        type: String,
        default: null
    },
    outDateLocal: {
        type: String,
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
