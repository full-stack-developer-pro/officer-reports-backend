const mongoose = require("mongoose");

const followUpScriptSchema = new mongoose.Schema({
    industryId: {
        type: mongoose.Schema.ObjectId,
        ref: "Industry",
    },
    content: {
        type: String,
    },
    additionalInfo: {
        type: String,
    },
},
    { timestamps: true }
);

const FollowUpScript = mongoose.model("FollowUpScript", followUpScriptSchema);

module.exports = FollowUpScript;
