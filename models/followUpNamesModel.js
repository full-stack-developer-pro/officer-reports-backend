const mongoose = require("mongoose");

const followUpNamesSchema = new mongoose.Schema({
    name: {
        type: String,
    },
},
    { timestamps: true }
);

const FollowUpNames = mongoose.model("FollowUpNames", followUpNamesSchema);

module.exports = FollowUpNames;