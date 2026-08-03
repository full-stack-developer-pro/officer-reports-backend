const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref : "Officer",
        required: true
    },
    clientName: {
        type: String,
    },
    companyName: {
        type: String,
        required: true
    },
    emailAddress: {
        type: String,
        default: null
    },
    websiteURL: {
        type: String,
        default: null
    },
    phoneNumber : {
        type: String,
        default: null
    },
    isTemporary: {
        type: Boolean,
    },
    isActive: {
        type: Boolean,
        default: true
    },
    address1: {
        type: String,
        default: null
    },
    address2: {
        type: String,
        default: null
    },
    city: {
        type: String,
        default: null
    },
    state: {
        type: String,
        default: null
    },
    country: {
        type: String,
        default: null
    },
    logoSmall: {
        type: String,
        default: null
    },
    logoMedium: {
        type: String,
        default: null
    },
    logoLarge: {
        type: String,
        default: null
    },
    logoOriginal: {
        type: String,
        default: null
    },
    postalCode: {
        type: String,
        default: null
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedDate: {
        type: Date,
        default: null
    },
    isEnabled: {
        type: Boolean,
        default: true
    },
    emailIncidentsToUsers: {
        type: Boolean,
    },
    useCleryReport: {
        type: Boolean,
        default: false
    },
    startDateTime: {
        type: Date,
        default: null
    }
},
{timestamps:true},
);

const Client = mongoose.model('Client', clientSchema);

module.exports = Client;
