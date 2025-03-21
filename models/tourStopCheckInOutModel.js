const mongoose = require('mongoose');

const tourStopCheckInOutScanSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site",
    },
    tourStopId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TourStop"
    },
    latitude: {
        type: Number,
    },
    longitude: {
        type: Number,
    },
    locationDistance: {
        type: Number,
    },
    locationRating: {
        type: String,
    },
    locationAccuracy: {
        type: String,
    },
    lastSiteScanMinutes: {
        type: Number,
    },
    lastScanMinutes: {
        type: Number,
    },
    isSync: {
        type: Boolean,
    },
    syncDate: {
        type: String,
        default: null
    },
    timeZone: {
        type: String,
    }
}, {
    timestamps: true
});

const TourStopScan = mongoose.model('TourStopScan', tourStopCheckInOutScanSchema);

module.exports = TourStopScan;