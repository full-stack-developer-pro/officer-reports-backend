const mongoose = require('mongoose');

const listSchema = new mongoose.Schema({
    listName: {
        type: String,
    },
    isDefault: {
        type: Boolean,
        default: false
    },
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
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

//type lists

// {
//     "TypeId": 44070,
//     "CustomerId": 60282,
//     "TypeName": "test",
//     "Color": "#c6c010"
// }