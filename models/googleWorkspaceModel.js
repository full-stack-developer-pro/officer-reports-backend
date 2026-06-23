const mongoose = require("mongoose");

const gmailAccountSchema = new mongoose.Schema({
    email: String,
    refreshToken: String,
    scope: String,
    expiryDate: Number
}, {
    timestamps: true
});

const GmailAccount = mongoose.model("GmailAccount", gmailAccountSchema);

module.exports = GmailAccount