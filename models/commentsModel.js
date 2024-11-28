const mongoose = require('mongoose');

const commentsSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    reportId: {
        type: mongoose.Schema.ObjectId,
    },
    relatedSection: {
        type: String,
    },
    comment: {
        type: String,
    },
    // 0 --> daily-report, 1 --> incident-report, 2 --> Maintenance, 3 --> Parking-Violation, 4 --> Temperature-Log
    // 5 --> visitor-Log, 6 --> truck-Log, 
    type: {
        type: Number,
        enum: [0,1,2,3,4,5,6]
    },
},
{timestamps:true},
);
const Comment = mongoose.model('Comment', commentsSchema);

module.exports = Comment;
