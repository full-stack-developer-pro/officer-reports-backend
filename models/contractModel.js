const mongoose = require("mongoose");
const contractorSchema = new mongoose.Schema({
    name: {
        type: String,
    },
    phoneNo: {
        type: String,
    },
    email: {
        type: String,
    },
    contractorAddress: {
        type: String
    },
    city: {
        type: String,
    },
    state: {
        type: String,
    },
    country: {
        type: String,
    },
    zipcode: {
        type: String,
    },
    noOfGuardRequired: {
        type: Number,
    },
    typeOfSecurity: {
        type: String
    },
    startDate: {
        type: String,
    },
    endDate: {
        type: String
    },
    startTime: {
        type: String,
    },
    endTime: {
        type: String
    },
    message: {
        type: String,
    },
    reminderTime: {
        type: String,
        default: null
    },
    reminderDuration: {
        type: String,
        enum: ["once", "everyday", "once_a_week", "twice_a_week", "once_a_month", "twice_a_month", "none"],
        default: "none"
    },
    reminderStatus: {
        type: Boolean,
        default: false
    },
    reminderComment: {
        type: String,
    },
    status: {
        type: String,
        default: "in progress",
    }
},
    { timestamps: true }
)
const Contractor = mongoose.model("Contractor", contractorSchema);

module.exports = Contractor;