const ActiveSession = require('../models/activeStatusModel');
const ClockInOut = require("../models/clockInOutModel");
const TimeSheet = require("../models/timesheetModel");
const Site = require("../models/sitesModel");

function formatHoursAndMinutes(start, end) {
  const diffMs = end - start;
  const totalMinutes = Math.floor(diffMs / 60000);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let result = "";

  if (hours > 0) result += `${hours} hr${hours > 1 ? "s" : ""}`;
  if (minutes > 0) result += `${hours > 0 ? " " : ""}${minutes} min${minutes > 1 ? "s" : ""}`;

  return result || "0 min";
}

function formatHoursAndMinutesByMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let result = "";

  if (hours > 0) result += `${hours} hr${hours > 1 ? "s" : ""}`;
  if (minutes > 0) result += `${hours > 0 ? " " : ""}${minutes} min${minutes > 1 ? "s" : ""}`;

  return result || "0 min";
}

const generateSessionToken = () => {
  return require('crypto').randomBytes(32).toString('hex');
};

const generateDeviceId = (req) => {
  return req.headers['user-agent'] + '-' + Date.now();
};

const getActiveShift = async (userId) => {
  return await ActiveSession.findOne({
    userId,
    isActive: true
  }).populate('clockInOutId');
};

async function calculateTotalMinutes(clientSiteId, firstClockEntry, lastClockEntry, clockIds) {
  const site = await Site.findById(clientSiteId);

  const defaultTotalMinutes = (!firstClockEntry || !lastClockEntry || !firstClockEntry.inDate || !lastClockEntry.outDate)
    ? 0
    : Math.floor(lastClockEntry.outDate.getTime() / 60000) -
      Math.floor(firstClockEntry.inDate.getTime() / 60000);

  const billableMinutes =
    site && site.excludeLunchBreakFromTimesheet
      ? Math.max(0, defaultTotalMinutes - 30)
      : Math.max(0, defaultTotalMinutes);

  const fullHours = Math.floor(billableMinutes / 60);
  const remainingMinutes = billableMinutes % 60;

  return remainingMinutes === 59
    ? (fullHours + 1) * 60
    : billableMinutes;
}

async function createOrUpdateTimeSheet({ userId, clientSiteId, endClock }) {
  let shiftStart = null;
  let clockIds = [];

  const session = await ActiveSession.findOne({
    userId,
    clientSiteId,
    clockIds: endClock._id,
  });

  const referenceDate = endClock.outDate || endClock.inDate || new Date();

  if (session?.clockIds?.length) {
    const sessionClocks = await ClockInOut.find({
      _id: { $in: session.clockIds },
    }).sort({ inDate: 1 });

    const validClocks = sessionClocks.filter((c) => {
      if (!c.inDate) return false;
      const diffHours = Math.abs((referenceDate - c.inDate) / (1000 * 60 * 60));
      return diffHours < 36;
    });

    if (validClocks.length) {
      clockIds = validClocks.map((c) => c._id);
      shiftStart = validClocks.find((c) => c.clockInType === 1) || validClocks[0];
    }
  }

  const existingTimeSheet = await TimeSheet.findOne({
    $or: [
      { clockInOutId: endClock._id },
      { clockIds: endClock._id }
    ]
  });

  if (existingTimeSheet?.clockIds?.length && !shiftStart) {
    const sheetClocks = await ClockInOut.find({
      _id: { $in: existingTimeSheet.clockIds },
    }).sort({ inDate: 1 });

    const validClocks = sheetClocks.filter((c) => {
      if (!c.inDate) return false;
      const diffHours = Math.abs((referenceDate - c.inDate) / (1000 * 60 * 60));
      return diffHours < 36;
    });

    if (validClocks.length) {
      clockIds = validClocks.map((c) => c._id);
      shiftStart = validClocks.find((c) => c.clockInType === 1) || validClocks[0];
    }
  }

  if (!shiftStart) {
    shiftStart = endClock;
    clockIds = [endClock._id];
  }

  if (!shiftStart.inDate || !endClock.outDate) {
    return null;
  }

  const totalMinutes = await calculateTotalMinutes(clientSiteId, shiftStart, endClock, clockIds);

  const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

  const query = existingTimeSheet
    ? { _id: existingTimeSheet._id }
    : { clockInOutId: endClock._id };

  const timeSheet = await TimeSheet.findOneAndUpdate(
    query,
    {
      userId,
      clientSiteId,
      clockInOutId: endClock._id,
      clockIds,
      startDateTime: shiftStart.inDateLocal,
      endDateTime: endClock.outDateLocal,
      totalMinutes,
      totalHours,
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );

  return timeSheet;
}

async function createTimeSheetFromSessionClockIds({ userId, clientSiteId, endClock }) {

  const session = await ActiveSession.findOne({
    userId,
    clientSiteId,
    clockIds: endClock._id
  });

  if (!session || !session.clockIds?.length) {
    return null;
  }

  const clocks = await ClockInOut.find({
    _id: { $in: session.clockIds }
  }).sort({ inDate: 1 });

  if (!clocks.length) return null;

  const shiftStart = clocks.find(c => c.clockInType === 1);
  if (!shiftStart || !endClock.outDate) return null;

  const totalMinutes = await calculateTotalMinutes(clientSiteId, shiftStart, endClock, session.clockIds);

  const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

  return TimeSheet.findOneAndUpdate(
    { clockInOutId: endClock._id },
    {
      userId,
      clientSiteId,
      clockInOutId: endClock._id,
      clockIds: session.clockIds,
      startDateTime: shiftStart.inDateLocal,
      endDateTime: endClock.outDateLocal,
      totalHours,
    },
    { upsert: true, new: true }
  );
}

module.exports = {
  formatHoursAndMinutes,
  formatHoursAndMinutesByMinutes,
  generateSessionToken,
  generateDeviceId,
  getActiveShift,
  calculateTotalMinutes,
  createOrUpdateTimeSheet,
  createTimeSheetFromSessionClockIds
};