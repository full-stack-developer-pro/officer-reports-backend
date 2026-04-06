const mongoose = require("mongoose");

const hourlyReportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "Officer" },
    clientSiteId: { type: mongoose.Schema.Types.ObjectId, ref: "Site" },
    notes: { type: String },
    attachments: [{ type: String }],
  },
  { timestamps: true }
);

const HourlyReport = mongoose.model("HourlyReport", hourlyReportSchema);

module.exports = HourlyReport;