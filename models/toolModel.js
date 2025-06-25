const mongoose = require('mongoose');

const toolSchema = new mongoose.Schema({
    toolName: {
        type: String,
    },
    planDuration: {
        type: String,
    },
    expiryDate: {
        type: Date,
    },
    cost: {
        type: Number,
    },
    name: {
        type: String,
    },
    email: {
        type: String,
    },
},
    { timestamps: true },
);

const Tool = mongoose.model('Tool', toolSchema);

module.exports = Tool;