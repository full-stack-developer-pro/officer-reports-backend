const mongoose = require('mongoose');

const availabilityScheduleSchema = new mongoose.Schema({
    officeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Office',
    },
    type: {
        type: String,
    },
    officerName: {
        type: String,
    },
    email: {
        type: String,
    },
    phone: {
        type: String,
    },
    city: {
        type: String,
    },
    days: {
        type: [String],
    },
    schedules: {
        type: Map,
        of: {
            start: { type: String },
            end: { type: String }
        }
    }
},
    { timestamps: true }
);

const AvailabilitySchedule = mongoose.model('AvailabilitySchedule', availabilityScheduleSchema);

module.exports = AvailabilitySchedule;