const mongoose = require('mongoose');

const vacationSchema = new mongoose.Schema({
    reason: {
        type: String
    },
    deletedDate: {
        type: String,
        default: null
    },
    emailAddress: {
        type: String
    },
    phone: {
        type: String,
    },
    startDate: {
        type: String,
    },
    endDate: {
        type: String,
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    updatedDate: {
        type: String,
        default: null
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    relievingOfficerId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    vacationRequestStatus: {
        type: String,
        default: "Pending"
    },
    vacationRequestStatusId: {
        type: String
    },
    emailSent: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const Vacation = mongoose.model('Vacation', vacationSchema);

module.exports = Vacation;