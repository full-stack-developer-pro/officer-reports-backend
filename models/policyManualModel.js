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
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category"
    },
    subCategoryName: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category"
    },
    promotions: {
        type: String
    },
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },

}, { timestamps: true });

const PolicyManual = mongoose.model('PolicyManual', policyManualSchema);

module.exports = PolicyManual;
