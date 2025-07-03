const mongoose = require("mongoose");

const timeSheetSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Site"
    },
    comment: {
        type: String,
    },
    timeDetails: [
        {
            startDateTime: {
                type: String
            },
            endDateTime: {
                type: String
            }
        }
    ],
},
    { timestamps: true },
);

const TimeSheet = mongoose.model('TimeSheet', timeSheetSchema);

module.exports = TimeSheet;
