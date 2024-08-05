const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
    },
    lastName: {
        type: String,
    },
    emailAddress: {
        type: String,
    },
    phoneNumber: {
        type: String,
    },
    company: {
        type: String,
    },
    address1: {
        type: String,
    },
    address2: {
        type: String,
    },
    city: {
        type: String,
    },
    state: {
        type: String,
    },
    postalCode: {
        type: String,
    },
    country: {
        type: String,
    },
    numberOfEmployees: {
        type: Number,
    },
    howDidYouFindUs: {
        type: String,
    },
    userName: {
        type: String,
    },
    password: {
        type: String,
    },
    confirmPassword: {
        type: String,
    },
    uuid : {
        type: String,
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
    role: { type: String, enum: ['admin'], default: 'admin' },
},
    { timestamps: true },
)
const User = mongoose.model("User", userSchema);

module.exports = User;