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
},
{timestamps:true},
);

const ListType = mongoose.model('ListType', listSchema);

module.exports = ListType;
