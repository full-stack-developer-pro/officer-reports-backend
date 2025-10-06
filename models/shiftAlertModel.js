const mongoose = require("mongoose");

const shiftAlertSchema = new mongoose.Schema({
  clockId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ClockInOut",
  },
  officerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Officer",
  },
  siteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Site",
  },
  date: {
    type: Date,
  },
  message: {
    type: String
  },
  location: {
    latitude: Number,
    longitude: Number
  },
  distanceFromSite: {
    type: Number,
  },
}, { timestamps: true });

const ShiftAlert = mongoose.model("ShiftAlert", shiftAlertSchema);

module.exports = ShiftAlert;
