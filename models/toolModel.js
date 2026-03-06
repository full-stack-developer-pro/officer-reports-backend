const mongoose = require('mongoose');

const toolSchema = new mongoose.Schema({
    toolName: {
        type: String,
    },
    planDuration: {
        type: [String],
        default: ["Monthly", "Yearly", "Quaterly", "bi-weekly", "weekly", "semi-annual", "2-years"]
    },
    paymentMode: {
        type: String
    },
    startDate: {
        type: Date,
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
    phoneNo: {
        type: String,
    },
    toolEmailId: {
        type: String,
    },
    password: {
        type: String,
    },
    accountNumber: {
        type: String
    }
},
    { timestamps: true },
);

const Tool = mongoose.model('Tool', toolSchema);

module.exports = Tool;