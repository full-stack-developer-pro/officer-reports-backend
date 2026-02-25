const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const officerFireSchema = new Schema({
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    hireDate: {
        type: Date
    },
    actionDate: {
        type: Date
    },
    reasonsForAction: {
        type: Array
    },
    comments: {
        type: String
    },
    actionType: {
        type: String,
        enum: ["fire", "rehire"],
    }
}, { timestamps: true }
);

const OfficerFire = mongoose.model('OfficerFire', officerFireSchema);
module.exports = OfficerFire;