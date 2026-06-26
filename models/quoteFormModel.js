const mongoose = require("mongoose");

const quoteFormSchema = new mongoose.Schema({
    name: {
        type: String,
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
    location: {
        type: String,
    },
    selectService: {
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
    followUpType: {
        type: String,
        enum: ["call", "email"],
    },
    followUpOthersText: {
        type: String,
    },
    status: {
        type: String,
        enum: ["followUpNeeded", "followUpAdded"],
        default: "followUpNeeded",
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
    lastReminderSentAt: {
        type: Date,
        default: null
    }
},
    { timestamps: true }
);

const QuoteForm = mongoose.model("QuoteForm", quoteFormSchema);

module.exports = QuoteForm;