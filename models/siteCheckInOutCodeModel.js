const mongoose = require('mongoose');

const qrCodeSchema = new mongoose.Schema({
    codeName: {
        type: String,
    },
    qrCodeUrl: {
        type: String,
    },
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
},
{ timestamps: true }
);

module.exports = mongoose.model('QRCode', qrCodeSchema);
