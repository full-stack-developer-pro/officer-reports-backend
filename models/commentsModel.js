const mongoose = require('mongoose');

const commentsSchema = new mongoose.Schema({
    adminId: {
        type: mongoose.Schema.ObjectId,
        ref: "Admin"
    },
    relatedSection: {
        type: String,
    },
    comment: {
        type: String,
    },
    // 0 --> daily-report, 1 --> incident-report, 2 --> Maintenance, 3 --> Parking-Violation, 4 --> Temperature-Log
    type: {
        type: Number,
        enum: [0,1,2,3,4]
    },
},
{timestamps:true},
);
const Comment = mongoose.model('Comment', commentsSchema);

module.exports = Comment;
