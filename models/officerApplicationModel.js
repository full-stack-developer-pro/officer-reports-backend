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
        },
        resume: {
            type: String,
            default: null
        },
        resumePublicId: {
            type: String,
            default: null
        },
        guardCard: {
            type: String,
            default: null
        },
        guardCardPublicId: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    });
const OfficerApplication = mongoose.model("OfficerApplication", officerApplicationSchema);

module.exports = OfficerApplication;