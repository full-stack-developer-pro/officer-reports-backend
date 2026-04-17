const mongoose = require("mongoose");

const workorderContentSchema = new mongoose.Schema(
  {
    content: { type: String },
  },
  { timestamps: true }
);

const WorkorderContent = mongoose.model("WorkorderContent", workorderContentSchema);

module.exports = WorkorderContent;