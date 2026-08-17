const mongoose = require("mongoose");

const clockInOutSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
    },
    clientSiteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
    },
    outgoingOfficerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
      default: null,
    },
    comment: {
      type: String,
    },
    post: {
      type: String,
      default: null
    },
    inDate: {
      type: Date,
    },
    outDate: {
      type: Date,
      default: null,
    },
    inDateLocal: {
      type: String,
      default: null,
    },
    outDateLocal: {
      type: String,
      default: null,
    },
    day: {
      type: String,
    },
    isComplete: {
      type: Boolean,
    },
    deviceType: {
      type: String,
    },
    minutesBetween: {
      type: Number,
      default: 0,
    },
    hoursBetween: {
      type: String,
      default: "",
    },
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    outLatitude: {
      type: Number,
      default: null,
    },
    outLongitude: {
      type: Number,
      default: null,
    },
    distance: {
      type: Number,
    },
    distanceOutTime: {
      type: Number,
      default: null,
    },
    locationRatingIn: {
      type: String,
    },
    locationRatingOut: {
      type: String,
      default: null,
    },
    clockInType: {
      type: Number,
      enum: [1, 2, 3], // 1: start-shift, 2: end-lunch, 3: end-break
    },
    clockOutType: {
      type: Number,
      enum: [1, 2, 3], // 1: end-shift, 2: start-lunch, 3: start-break
      default: null,
    },
    addBy: {
      type: String,
      default: "officer",
    },
    is_updated: {
      type: Boolean,
      default: false,
    },
    equipments: {
      type: Object,
    }
  },
  { timestamps: true },
);

clockInOutSchema.index({ userId: 1 });
clockInOutSchema.index({ clientSiteId: 1 });
clockInOutSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ClockInOut", clockInOutSchema);
