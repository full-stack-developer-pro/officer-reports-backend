const mongoose = require("mongoose");

const activeSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Officer",
    required: true
  },
  clockInOutId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ClockInOut",
    required: true
  },
  clientSiteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Site",
    required: true
  },
  deviceType: String,
  deviceId: String,
  sessionToken: String,
  isActive: {
    type: Boolean,
    default: true
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

const ActiveSession = mongoose.model('ActiveSession', activeSessionSchema);
module.exports = ActiveSession;