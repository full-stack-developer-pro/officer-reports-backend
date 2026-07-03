const mongoose = require('mongoose');

const photoStampsSchema = new mongoose.Schema({
    date: {
        type: Date,
    },
    attachments: [
        {
            _id: {
                type: mongoose.Schema.Types.ObjectId,
                auto: true,
            },
            url: {
                type: String,
            },
            public_id: {
                type: String,
            },
            resource_type: {
                type: String,
            },
        },
    ],
    siteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },

}, { timestamps: true });

const PhotoStamps = mongoose.model('PhotoStamps', photoStampsSchema);

module.exports = PhotoStamps;