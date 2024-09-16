const mongoose = require('mongoose');

const observationSchema = new mongoose.Schema({
    observationTypeId: {
        type: mongoose.Schema.ObjectId,
        ref: "Type"
    },
    observationDate: {
        type: Date,
        default: Date.now 
    },
    observationDateDisplay: {
        type: Date,
        default: Date.now 
    },
    afterTypeChange: {
        type: Boolean
    },
    comments: {
        type: String ,
    },
},
{timestamps:true},
);

const Observation = mongoose.model('Observation', observationSchema);

module.exports = Observation;
