const mongoose = require("mongoose");

const hourlyReportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "Officer" },
    clientSiteId: { type: mongoose.Schema.Types.ObjectId, ref: "Site" },
    notes: { type: String },
    attachments: [
      {
        url: { type: String },
        path: { type: String },
        name: { type: String },
        public_id: { type: String },
        resource_type: { type: String }
      }
    ],
    emailSent: {
      type: Boolean,
      default: false
    },
  },
  { timestamps: true }
);

const HourlyReport = mongoose.model("HourlyReport", hourlyReportSchema);

module.exports = HourlyReport;