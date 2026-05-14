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
},
    { timestamps: true }
);

const QuoteForm = mongoose.model("QuoteForm", quoteFormSchema);

module.exports = QuoteForm;