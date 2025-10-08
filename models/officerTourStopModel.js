const mongoose = require('mongoose');

const tourStopSchema = new mongoose.Schema({
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },
    tourStopName: {
        type: String
    },
    officerMessage: {
        type: String
    },
    placementInstructions: {
        type: String,
    },
    typeName: {
        type: String,
        enum: ["QRCode", "NFCTag"]
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    },
    qrCode: { type: String },
},
    { timestamps: true },
);

const TourStop = mongoose.model('TourStop', tourStopSchema);

module.exports = TourStop;
