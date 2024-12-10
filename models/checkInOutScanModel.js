const mongoose = require('mongoose');

const checkInOutScanSchema = new mongoose.Schema({
    inUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    outUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer",
        default: null
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site",
    },
    qrCodeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "QRCode"
    },
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    inScanDate: {
        type: String,
    },
    outScanDate: {
        type: String,
        default: null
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

const CheckInOutScan = mongoose.model('CheckInOutScan', checkInOutScanSchema);

module.exports = CheckInOutScan;