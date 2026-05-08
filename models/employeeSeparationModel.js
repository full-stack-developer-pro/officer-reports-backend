const mongoose = require("mongoose");

const separationReportSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Officer",
        },
        siteId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Site",
        },
        employeeName: {
            type: String,
            trim: true,
        },
        hireDate: {
            type: Date,
        },
        lastDayWorked: {
            type: Date,
        },
        typeOfSeparation: [{
            type: String,
        }],
        otherReason: {
            type: String,
        },
        detailsComments: {
            type: String,
        },
        companyPropertyReturned: {
            uniform: {
                type: Boolean,
            },
            badgeId: {
                type: Boolean,
            },
            radioEquipment: {
                type: Boolean,
            },
            keysAccessCards: {
                type: Boolean,
            },
            other: {
                type: String,
            },
        },
        employeeSignature: {
            type: String,
        },
        employeeSignatureDate: {
            type: Date,
        },
        supervisorHrSignature: {
            type: String,
        },
        supervisorHrSignatureDate: {
            type: Date,
        },
    },
    {
        timestamps: true,
    }
);

const SeparationReport = mongoose.model("SeparationReport", separationReportSchema);

module.exports = SeparationReport;