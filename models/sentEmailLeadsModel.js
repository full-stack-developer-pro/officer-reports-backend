const mongoose = require("mongoose");

const sentEmailLeadsSchema = new mongoose.Schema({
    name: {
        type: String,
    },
    reason: {
        type: String,
    },
    describe: {
        type: String,
    },
    isClosed: {
        type: Boolean,
    },
    phoneNumber: {
        type: String,
    },
    company: {
        type: String,
    },
    email: {
        type: String,
    },
    senderEmail: {
        type: String,
    },
    location: {
        type: String,
    },
    industry: {
        type: String,
    },
    positionOfPerson: {
        type: String,
    },
    guardNeeds: {
        type: String,
    },
    url: {
        type: String,
    },
    notes: {
        type: String,
    },
    followUpBy: {
        type: mongoose.Schema.ObjectId,
        ref: "FollowUpNames",
    },
    contactPersons: [{
        name: String,
        email: String,
        phone: String,
    }],
    followUpOthersText: {
        type: String,
    },
    followUpType: {
        type: String,
        enum: ["call", "email", "others"],
    },
    status: {
        type: String,
        enum: ["followUpNeeded", "followUpAdded"],
        default: "followUpNeeded",
    },
    isArchived: {
        type: Boolean,
        default: false,
    },
    type: {
        type: String,
        enum: ["quote", "job"],
        default: "quote",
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
    reminderComment: {
        type: String,
    },
    reminderStatus: {
        type: Boolean,
        default: true
    },
},
    { timestamps: true }
);

const SentEmailLeads = mongoose.model("SentEmailLeads", sentEmailLeadsSchema);

module.exports = SentEmailLeads;
