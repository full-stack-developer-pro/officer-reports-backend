const mongoose = require('mongoose');

const siteAssignmentSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    typeListId: {
        type: mongoose.Schema.ObjectId,
        ref: "ListType"
    },
    siteIds: [{
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    }],
    category: {
        type: String,
        enum: ["Equipment","Incident","Maintenance","Observation","Parking_Violation","Visitor_ID"]
    },
},
{timestamps:true},
);

const SiteAssignment = mongoose.model('SiteAssignment', siteAssignmentSchema);

module.exports = SiteAssignment;