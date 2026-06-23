const mongoose = require("mongoose");

const activeSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Officer",
  },
  clockInOutId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ClockInOut",
  },
  clientSiteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Site",
  },
  clockIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "ClockInOut"
  }],
  deletedClockIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "ClockInOut"
  }],
  sessionToken: String,
  isActive: {
    type: Boolean,
    default: true
  },
  lastClockType: {
    type: String,
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

const ActiveSession = mongoose.model('ActiveSession', activeSessionSchema);
module.exports = ActiveSession;