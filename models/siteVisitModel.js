const mongoose = require('mongoose');

const siteVisitSchema = new mongoose.Schema({
    clientId: {
       type: mongoose.Schema.Types.ObjectId,
        ref: "Client"
    },
    siteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site",
    },
    visitDay: {
        type: String,
    },
    visitDate: {
        type: Date,
    },
    visitorName: {
        type: String,
    },
    feedback: {
        type: String,
    },
}, {
    timestamps: true 
});

const SiteVisitModel = mongoose.model('SiteVisit', siteVisitSchema);

module.exports = SiteVisitModel;
