const mongoose = require('mongoose');

const siteMemoSchema = new mongoose.Schema({
    siteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    officerId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    signature: {
        type: String,
    },
    isSigned: {
        type: Boolean,
        default: false
    },
},
{ timestamps: true }
);

const SiteMemo = mongoose.model('SiteMemo', siteMemoSchema);

module.exports = SiteMemo;