const mongoose = require('mongoose');

const listSchema = new mongoose.Schema({
    color: {
        type: String,
    },
    typeName: {
        type: String,
    },
    category: {
        type: String,
        enum: ["Equipment","Incident","Maintenance","Observation","Parking_Violation","Visitor_ID"]
    },
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref : "Officer",
        required: true
    },
},
{timestamps:true},
);

const ListType = mongoose.model('Type', listSchema);

module.exports = ListType;