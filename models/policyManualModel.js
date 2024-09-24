const mongoose = require('mongoose');

const policyManualSchema = new mongoose.Schema({
    title: {
        type: String,
    },
    details: {
        type: String,
    },
    attachments: {
        type: Array,
    },
    categoryName: {
        type: String,
    },
    subCategoryName: {
        type: String,
    },
    promotions: {
        type: String
    },
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Admin"
    },

}, { timestamps: true });

const PolicyManual = mongoose.model('PolicyManual', policyManualSchema);

module.exports = PolicyManual;
