const mongoose = require("mongoose");

const workorderContentSchema = new mongoose.Schema(
  {
    content: { type: String },
    title: { type: String },
    organizationId: { type: mongoose.Schema.ObjectId, ref: "Officer" },
  },
  { timestamps: true }
);

const WorkorderContent = mongoose.model("WorkorderContent", workorderContentSchema);

module.exports = WorkorderContent;