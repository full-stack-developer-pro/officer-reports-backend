const ActiveSession = require('../models/activeStatusModel');
const ClockInOut = require("../models/clockInOutModel");
const TimeSheet = require("../models/timesheetModel");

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

// async function createOrUpdateTimeSheet({ userId, clientSiteId, endClock }) {
//   const activeSession = await ActiveSession.findOne({
//     userId,
//     isActive: true
//   });

//   let shiftStart = null;
//   let clockIds = [];

//   if (activeSession && activeSession.clockIds?.length) {
//     shiftStart = await ClockInOut.findOne({
//       _id: { $in: activeSession.clockIds },
//       clockInType: 1
//     }).sort({ inDate: 1 });

//     clockIds = activeSession.clockIds;
//   }

//   if (!shiftStart) {
//     shiftStart = await ClockInOut.findById(endClock._id);

//     if (!shiftStart || !shiftStart.inDate || !endClock.outDate) {
//       return null;
//     }

//     clockIds = [shiftStart._id];
//   }

//   if (!shiftStart || !endClock.outDate) return null;

//   const totalMinutes = Math.max(
//     0,
//     Math.floor((endClock.outDate - shiftStart.inDate) / 60000)
//   );

//   const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

//   const timesheet = await TimeSheet.findOneAndUpdate(
//     {
//       clockInOutId: endClock._id
//     },
//     {
//       userId,
//       clientSiteId,
//       clockInOutId: endClock._id,
//       clockIds,
//       startDateTime: shiftStart.inDateLocal,
//       endDateTime: endClock.outDateLocal,
//       totalHours,
//       totalMinutes
//     },
//     {
//       upsert: true,
//       new: true
//     }
//   );

//   await ActiveSession.updateMany(
//     { userId, isActive: true },
//     { isActive: false }
//   );

//   return timesheet;
// }

async function createOrUpdateTimeSheet({ userId, clientSiteId, endClock }) {
  let shiftStart = null;
  let clockIds = [];

  const session = await ActiveSession.findOne({
    userId,
    clientSiteId,
    clockIds: endClock._id,
  });

  if (session?.clockIds?.length) {
    clockIds = session.clockIds;

    shiftStart = await ClockInOut.findOne({
      _id: { $in: session.clockIds },
      clockInType: 1,
    }).sort({ inDate: 1 });
  }

  if (!shiftStart) {
    const existingTimeSheet = await TimeSheet.findOne({
      clockInOutId: endClock._id,
    });

    if (existingTimeSheet?.clockIds?.length) {
      clockIds = existingTimeSheet.clockIds;

      shiftStart = await ClockInOut.findOne({
        _id: { $in: existingTimeSheet.clockIds },
        clockInType: 1,
      }).sort({ inDate: 1 });
    }
  }

  if (!shiftStart) {
    shiftStart = endClock;
    clockIds = [endClock._id];
  }

  if (!shiftStart.inDate || !endClock.outDate) {
    return null;
  }

  const totalMinutes = Math.max(0, Math.floor((endClock.outDate - shiftStart.inDate) / 60000)
  );

  const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

  const timeSheet = await TimeSheet.findOneAndUpdate(
    {
      clockInOutId: endClock._id,
    },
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

  const totalMinutes = Math.floor(
    (endClock.outDate - shiftStart.inDate) / 60000
  );

  const totalHours = formatHoursAndMinutesByMinutes(
    Math.max(0, totalMinutes)
  );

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
  createOrUpdateTimeSheet,
  createTimeSheetFromSessionClockIds
};