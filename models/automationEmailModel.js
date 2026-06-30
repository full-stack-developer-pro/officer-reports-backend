const mongoose = require("mongoose");

const AutomatedEmailSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["lunch", "break", "hourly-report", "dar-report"],
        required: true,
        unique: true,
    },
    subject: {
        type: String,
    },
    emailContent: {
        type: String,
    },
    officerNamePlaceholder: {
        type: String,
        default: "{officerName}"
    },
    shiftHourTimings: [
        {
            shiftHour: { type: Number },           // 8, 9, 10, 11, 12
            sendBeforeEndShift: { type: Number }   // hours before shift ends to send email
        }
    ]
}, { timestamps: true });

const AutomatedEmailModel = mongoose.model("AutomatedEmail", AutomatedEmailSchema);

module.exports = AutomatedEmailModel;