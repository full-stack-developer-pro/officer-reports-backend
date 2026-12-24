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
    startTime: {
        type: String,
        default: null
    },
    endTime: {
        type: String,
        default: null
    },
    leaveType: {
        type: String,
    },
    isHalfDay: {
        type: Boolean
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
    coverageApplicants: [
        {
            officerId: {
                type: mongoose.Schema.ObjectId,
                ref: "Officer",
                required: true
            },
            appliedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],
    vacationRequestStatus: {
        type: String,
        default: "Pending"
    },
    vacationRequestStatusId: {
        type: String
    },
    acceptedBy: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer",
        default: null
    },
    acceptedByType: {
        type: String,
        enum: ["admin", "relievingOfficer", null],
        default: null
    },
    acceptedByRole: {
        type: String,
        default: null
    },
    acceptedAt: {
        type: Date,
        default: null
    },
    emailSent: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const Vacation = mongoose.model('Vacation', vacationSchema);

module.exports = Vacation;