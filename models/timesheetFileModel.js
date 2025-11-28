const mongoose = require("mongoose");

const timeSheetFileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },
    file: {
        type: String,
    }
},
    { timestamps: true },
);

const TimeSheetFile = mongoose.model('TimeSheetFile', timeSheetFileSchema);

module.exports = TimeSheetFile;