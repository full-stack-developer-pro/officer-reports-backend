const mongoose = require('mongoose');

const sosSchema = new mongoose.Schema({
    userId: {
       type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
         ref: "Officer"
     },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site",
    },
    latitude: {
        type: Number,
    },
    longitude: {
        type: Number,
    },
    description: {
        type: String,
        default: null
    },
    additionalNotes: {
        type: String,
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedDate: {
        type: String,
        default: null
    },
    isClosed: {
        type: Boolean,
        default: false
    },
    closedDate: {
        type: String,
        default: null
    },
    closedById: {
        type: Number,
        default: 0
    },
    timeZone: {
        type: String,
    },
    phone: {
        type: String,
        default: null
    },
}, {
    timestamps: true 
});

const SOSModel = mongoose.model('SOS', sosSchema);

module.exports = SOSModel;


// {
//     "sosReportId": 1661,
//     "officerFullName": "Hussain, Musa",
//     "createdDate": "2024-10-21T04:35:00.000Z",
//     "clientName": "Allied Universal",
//     "siteName": "Home Depot",
//     "timeZoneName": "America/Los_Angeles",
//     "additionalNotes": "closing"
// }
