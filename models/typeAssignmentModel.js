const mongoose = require('mongoose');

const typeAssignmentSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    typeListId: {
        type: mongoose.Schema.ObjectId,
        ref: "ListType"
    },
    typeIds: [{
        type: mongoose.Schema.ObjectId,
        ref: "Type"
    }],
    category: {
        type: String,
        enum: ["Equipment","Incident","Maintenance","Observation","Parking_Violation","Visitor_ID"]
    },
},
{timestamps:true},
);

const TypeAssignment = mongoose.model('TypeAssignment', typeAssignmentSchema);

module.exports = TypeAssignment;