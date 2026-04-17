const mongoose = require("mongoose");

const workorderSignSchema = new mongoose.Schema(
  {
    workOrderId: { type: mongoose.Schema.ObjectId, ref: "WorkorderContent" },
    officerId: { type: mongoose.Schema.ObjectId, ref: "Officer" },
    sign: { type: String },
    signDate: { type: Date },
  },
  { timestamps: true }
);

const WorkorderSign = mongoose.model("WorkorderSign", workorderSignSchema);

module.exports = WorkorderSign;