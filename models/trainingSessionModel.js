const mongoose = require('mongoose');

const trainingSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.Types.ObjectId,
         ref: "Officer"
     },
    firstName: {
        type: String,
    },
    lastName: {
        type: String,
    },
    company: {
        type: String,
    },
    phoneNo: {
        type: String,
    },
    country: {
        type: String,
    },
    province: {
        type: String,
    },
}, {
    timestamps: true 
});

const TrainingSession = mongoose.model('Training', trainingSchema);

module.exports = TrainingSession;
