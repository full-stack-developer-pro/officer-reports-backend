const mongoose = require("mongoose");

const officerApplicationSchema = new mongoose.Schema(
    {
        name: {
            type: String,
        },
        email: {
            type: String,
        },
        phone: {
            type: String,
        },
        city: {
            type: String,
        },
        officerType: {
            type: String,
        },
        schedules: {
            type: Map,
            of: {
                start: { type: String },
                end: { type: String }
            }
        }
    },
    {
        timestamps: true
    });
const OfficerApplication = mongoose.model("OfficerApplication", officerApplicationSchema);

module.exports = OfficerApplication;