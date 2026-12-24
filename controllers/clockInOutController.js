const response = require("../services/response");
const ClockInOut = require("../models/clockInOutModel");
const Schedule = require("../models/scheduleModel");
const Site = require("../models/sitesModel");
const ShiftAlert = require("../models/shiftAlertModel");
const Officer = require("../models/officersModel");
const TimeSheet = require("../models/timesheetModel");
const ActiveSession = require("../models/activeStatusModel");
const DisciplinaryAction = require("../models/disciplinaryActionReport");
const SeparationReport = require("../models/employeeSeparationModel");
const haversine = require("haversine");
const mongoose = require("mongoose");
const moment = require("moment-timezone");
const SITE_TZ = "America/Los_Angeles";
const {
  sendOfficerLeftSiteEmail,
  sendClockInEmail,
  sendClockOutEmail,
} = require("../services/emailService");
const NotificationService = require("../services/notificationService");
const socket = require("../services/socketManager");
const {
  createOrUpdateTimeSheet,
  createTimeSheetFromSessionClockIds,
  formatHoursAndMinutesByMinutes,
  generateSessionToken,
  calculateTotalMinutes,
} = require("../services/helper");
const SiteMemo = require("../models/siteMemoModel");
const SiteMemoContent = require("../models/siteMemoContentModel");
const SiteMemoSignature = require("../models/siteMemoSignatureModel");

function getClockInTypeString(type) {
  switch (type) {
    case 1:
      return "start-shift";
    case 2:
      return "end-lunch";
    case 3:
      return "end-break";
    default:
      return "unknown";
  }
}

function getClockOutTypeString(type) {
  switch (type) {
    case 1:
      return "end-shift";
    case 2:
      return "start-lunch";
    case 3:
      return "start-break";
    default:
      return "unknown";
  }
}

function getActionMessage(clockInType) {
  switch (clockInType) {
    case 1:
      return "Shift started";
    case 2:
      return "Lunch break ended";
    case 3:
      return "Break ended";
    default:
      return "Action completed";
  }
}

function getOutActionMessage(clockOutType) {
  switch (clockOutType) {
    case 1:
      return "Shift ended";
    case 2:
      return "Lunch break started";
    case 3:
      return "Break started";
    default:
      return "Action completed";
  }
}

function formatFakeTime(m) {
  return moment.utc(m.format("YYYY-MM-DDTHH:mm:ss")).format("hh:mm A");
}

module.exports.startShift = async (req, res) => {
  const {
    userId,
    clientSiteId,
    clockInType,
    latitude,
    longitude,
    deviceType,
    sessionToken,
    outgoingOfficerId,
    post,
    equipments
  } = req.body;
  try {
    const nowUtc = new Date();

    const nowPT = moment().tz(SITE_TZ);
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));
    const day = nowPT.format("dddd");

    const officer = await Officer.findById(userId);

    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found.",
        data: null,
      });
    }

    if (!officer.organizationId) {
      if (
        !officer.anti_harassment ||
        !officer.anti_harassment_sign ||
        !officer.anti_harassment_signed_date
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Your anti-harassment document has expired or is not signed. Please sign it before starting your shift.",
          data: null,
        });
      }

      if (
        !officer.zero_tolerance ||
        !officer.zero_tolerance_sign ||
        !officer.zero_tolerance_signed_date
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Your Zero Tolerance Policy document has expired or is not signed. Please sign it before starting your shift.",
          data: null,
        });
      }

      const clockinoutCount = await ClockInOut.countDocuments({ userId });

      if (!officer.handbook && clockinoutCount === 0) {
        return res.status(400).json({
          success: false,
          message: "Please sign the handbook before starting your first shift.",
          data: null,
        });
      }
    }

    if (!officer.organizationId) {
      const unsignedSeparation = await SeparationReport.findOne({
        userId: userId,
        $or: [
          { employeeSignature: { $exists: false } },
          { employeeSignature: null },
          { employeeSignature: "" },
        ],
      });

      if (unsignedSeparation) {
        return res.status(400).json({
          success: false,
          message:
            "You have a pending Separation Report. Please sign it before starting your shift.",
          data: null,
        });
      }

      const unsignedRecord = await DisciplinaryAction.findOne({
        officerId: userId,
        $or: [
          { employeeSignature: { $exists: false } },
          { employeeSignature: null },
          {
            "employeeSignature.name": {
              $exists: false,
            },
          },
          { "employeeSignature.name": null },
          { "employeeSignature.name": "" },
        ],
      });

      if (unsignedRecord) {
        return res.status(400).json({
          success: false,
          message:
            "You have pending disciplinary action(s). Please sign them before starting your shift.",
          data: null,
        });
      }
    }

    const siteData = await Site.findById(clientSiteId).select(
      "memoContent geofenceCenter geofenceRadius",
    );
    if (!siteData) {
      return res.status(404).json({
        success: false,
        message: "Site not found.",
        data: null,
      });
    }

    const hasMemo =
      typeof siteData?.memoContent === "string" &&
      siteData.memoContent.trim().length > 0;

    if (!officer.organizationId && hasMemo) {
      const unsignedSiteMemo = await SiteMemo.findOne({
        siteId: clientSiteId,
        officerId: userId,
        isSigned: true,
      });

      if (!unsignedSiteMemo) {
        return res.status(400).json({
          success: false,
          message:
            "You have not signed the site memo for this site. Please sign it before starting your shift.",
          data: null,
        });
      }
    }

    // const siteMemoContents = await SiteMemoContent.find({
    //   siteId: clientSiteId,
    //   memoContent: { $regex: /\S/ },
    // }).select("_id");

    // if (siteMemoContents.length > 0) {
    //   const memoIds = siteMemoContents.map((memo) => memo._id);
    //   const signedMemoCount = await SiteMemoSignature.countDocuments({
    //     memoId: { $in: memoIds },
    //     siteId: clientSiteId,
    //     officerId: userId,
    //     isSigned: true,
    //     signature: { $regex: /\S/ },
    //   });

    //   if (signedMemoCount !== siteMemoContents.length) {
    //     return res.status(400).json({
    //       success: false,
    //       message:
    //         "You have not signed all site memos for this site. Please sign them before starting your shift.",
    //       data: null,
    //     });
    //   }
    // }

    const siteLatitude = siteData.geofenceCenter.latitude;
    const siteLongitude = siteData.geofenceCenter.longitude;
    const geofenceRadius = siteData.geofenceRadius;

    const start = {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
    };
    const end = { latitude: siteLatitude, longitude: siteLongitude };
    const distance = haversine(start, end, { unit: "meter" });

    let locationRatingIn;
    if (distance <= 25) {
      locationRatingIn = "Very Good";
    } else if (distance <= 50) {
      locationRatingIn = "Good";
    } else {
      locationRatingIn = "Average";
    }

    if (distance > geofenceRadius) {
      return res.status(200).json({
        success: true,
        message: "You are not at the site location.",
        distance,
        data: null,
      });
    }

    const clockTypeString = getClockInTypeString(clockInType);
    const actionMessage = getActionMessage(clockInType);

    if (clockInType === 1) {
      const activeSession = await ActiveSession.findOne({
        userId,
        isActive: true,
      });

      if (activeSession) {
        if (activeSession.clientSiteId.toString() === clientSiteId) {
          return res.status(400).json({
            success: false,
            message: "You have already started a shift at this site.",
            data: null,
          });
        } else {
          return res.status(400).json({
            success: false,
            message:
              "You already have an ongoing shift at a different site. Complete it before starting a new shift.",
            data: null,
          });
        }
      }

      if (post && String(post).trim() !== "") {
        const existingSessions = await ActiveSession.find({
          clientSiteId,
          isActive: true,
          userId: { $ne: userId },
        })
          .populate("userId", "firstName lastName")
          .populate("clockIds", "post")
          .populate("clockInOutId", "post");

        for (const session of existingSessions) {
          const clockRecords = [
            ...(Array.isArray(session.clockIds) ? session.clockIds : []),
            session.clockInOutId,
          ].filter(Boolean);

          const matchingClock = clockRecords.find(
            (c) =>
              c &&
              c.post &&
              String(c.post).trim().toLowerCase() === String(post).trim().toLowerCase()
          );

          if (matchingClock) {
            const officerName = session.userId
              ? `${session.userId.firstName || ""} ${session.userId.lastName || ""}`.trim()
              : "Another officer";
            return res.status(400).json({
              success: false,
              message: `${officerName} is already clocked in at ${post} post.`,
              data: null,
            });
          }
        }
      }

      const schedules = await Schedule.find({
        officerId: userId,
        siteId: clientSiteId,
        from: { $lte: nowFakeUTC.toDate() },
        to: { $gte: nowFakeUTC.toDate() },
      });

      let schedule = null;
      let dateObj = null;

      let nearestUpcomingSchedule = null;
      let nearestUpcomingDate = null;

      for (const sch of schedules) {
        if (!sch.dates?.length) continue;

        const activeDate = sch.dates.find((d) => {
          const start = moment.utc(d.startDateTime);
          const end = moment.utc(d.endDateTime);

          return nowFakeUTC.isBetween(start, end, null, "[)");
        });

        if (activeDate) {
          schedule = sch;
          dateObj = activeDate;
          break;
        }

        const upcoming = sch.dates
          .filter((d) => moment.utc(d.startDateTime).isAfter(nowFakeUTC))
          .sort(
            (a, b) =>
              moment.utc(a.startDateTime).valueOf() -
              moment.utc(b.startDateTime).valueOf()
          )[0];

        if (upcoming) {
          if (
            !nearestUpcomingDate ||
            moment.utc(upcoming.startDateTime).isBefore(
              moment.utc(nearestUpcomingDate.startDateTime)
            )
          ) {
            nearestUpcomingSchedule = sch;
            nearestUpcomingDate = upcoming;
          }
        }
      }

      if (schedule && dateObj) {
        // continue your existing code...
      }

      if (nearestUpcomingDate) {
        const shiftStart = moment.utc(nearestUpcomingDate.startDateTime);
        const allowedStartTime = shiftStart.clone();

        const allowedStartDisplay = formatFakeTime(allowedStartTime);

        if (nowFakeUTC.isBefore(allowedStartTime)) {
          return res.status(400).json({
            success: false,
            message: `You can start shift at or after ${allowedStartDisplay} on ${shiftStart.format("YYYY-MM-DD")}. Please wait until then to clock in.`,
            data: null,
          });
        }

        schedule = nearestUpcomingSchedule;
        dateObj = nearestUpcomingDate;
      }

      if (!schedule || !dateObj) {
        return res.status(400).json({
          success: false,
          message: "You do not have any shift for today.",
          data: null,
        });
      }

      if (schedule.status === false) {
        return res.status(400).json({
          success: false,
          message: "Your scheduled shift is currently inactive. Please contact your supervisor for assistance.",
          data: null,
        });
      }

      const newClockIn = new ClockInOut({
        userId,
        clientSiteId,
        inDate: nowUtc,
        inDateLocal: nowPT.format(),
        isComplete: false,
        minutesBetween: 0,
        clockInType: 1,
        deviceType,
        latitude,
        longitude,
        day,
        distance: distance.toFixed(2),
        locationRatingIn,
        outgoingOfficerId: outgoingOfficerId || null,
        post,
        equipments
      });

      await newClockIn.save();

      //Live event for admin
      const populatedClockIn = await ClockInOut.findById(newClockIn._id)
        .populate("userId", "firstName")
        .populate("clientSiteId", "siteName geofenceCenter");
      if (socket) {
        socket.getIO().to("admin-room").emit("new-clock-in", {
          officerId: userId,
          clockInData: populatedClockIn,
          timestamp: new Date(),
        });
        socket.getInstance().sendActiveOfficersToAdmin();
      }

      const newSessionToken = generateSessionToken();
      const activeSessionData = new ActiveSession({
        userId,
        clockInOutId: newClockIn._id,
        clientSiteId,
        deviceType,
        sessionToken: newSessionToken,
        lastClockType: clockTypeString,
        clockIds: [newClockIn._id],
      });

      await activeSessionData.save();

      if (schedule && dateObj) {
        await Schedule.updateOne(
          {
            _id: schedule._id,
            "dates._id": dateObj._id,
          },
          {
            $set: {
              "dates.$.lateNotified": true,
            },
          }
        );
      }

      if (clockInType === 1) {
        sendClockInEmail(userId, clientSiteId, nowPT);
      }

      const responseData = {
        ...newClockIn.toObject(),
        sessionToken: newSessionToken,
      };

      res.status(201).json({
        success: true,
        message: actionMessage,
        data: responseData,
      });
    } else {
      if (!sessionToken) {
        return res.status(400).json({
          success: false,
          message: "Session token is required to start lunch or break.",
          data: null,
        });
      }

      const activeSession = await ActiveSession.findOne({
        userId,
        isActive: true,
        sessionToken: sessionToken,
      }).populate("clockInOutId");

      if (!activeSession) {
        return res.status(400).json({
          success: false,
          message: "No active shift found. Please start a shift first.",
          data: null,
        });
      }

      const newClockIn = new ClockInOut({
        userId,
        clientSiteId,
        inDate: nowUtc,
        inDateLocal: nowPT.format(),
        isComplete: false,
        minutesBetween: 0,
        clockInType,
        deviceType,
        latitude,
        longitude,
        day,
        distance: distance.toFixed(2),
        locationRatingIn,
        outgoingOfficerId: outgoingOfficerId || null,
        equipments
      });

      await newClockIn.save();

      activeSession.clockInOutId = newClockIn._id;
      activeSession.lastActivity = new Date();
      activeSession.lastClockType = clockTypeString;
      activeSession.clockIds.push(newClockIn._id);
      await activeSession.save();

      const responseData = {
        ...newClockIn.toObject(),
        sessionToken: activeSession.sessionToken,
      };

      res.status(201).json({
        success: true,
        message: actionMessage,
        data: responseData,
      });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      error,
      data: null,
    });
  }
};

module.exports.endShift = async (req, res) => {
  const {
    userId,
    clockOutType,
    clientSiteId,
    outLatitude,
    outLongitude,
    sessionToken,
  } = req.body;

  try {
    const activeSession = await ActiveSession.findOne({
      userId,
      isActive: true,
      sessionToken,
    }).populate("clockInOutId");

    if (!activeSession) {
      return res.status(400).json({
        success: false,
        message: "No active shift found or session expired",
        data: null,
      });
    }

    const currentShift = activeSession.clockInOutId;

    const siteData = await Site.findById(clientSiteId);
    if (!siteData) {
      return res.status(404).json({
        success: false,
        message: "Site not found.",
        data: null,
      });
    }

    const start = {
      latitude: parseFloat(outLatitude),
      longitude: parseFloat(outLongitude),
    };
    const end = {
      latitude: siteData.geofenceCenter.latitude,
      longitude: siteData.geofenceCenter.longitude,
    };

    const distance = haversine(start, end, { unit: "meter" });

    let locationRatingOut;
    if (distance <= 25) {
      locationRatingOut = "Very Good";
    } else if (distance <= 50) {
      locationRatingOut = "Good";
    } else {
      locationRatingOut = "Average";
    }

    if (distance > siteData.geofenceRadius) {
      return res.status(200).json({
        success: true,
        message: "You are not at the site location.",
        distance,
        data: null,
      });
    }

    const clockTypeString = getClockOutTypeString(clockOutType);
    const actionMessage = getOutActionMessage(clockOutType);

    const outUtc = new Date();
    const outLocal = moment(outUtc).tz(SITE_TZ);
    const inUtc = currentShift.inDate;
    const inLocal = moment.tz(currentShift.inDateLocal, SITE_TZ);

    const minutesBetween = Math.floor((outUtc - inUtc) / 60000);
    const hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);

    currentShift.outDate = outUtc;
    currentShift.outDateLocal = outLocal.format();
    currentShift.isComplete = true;
    currentShift.clockOutType = clockOutType;
    currentShift.outLatitude = outLatitude;
    currentShift.outLongitude = outLongitude;
    currentShift.distanceOutTime = distance.toFixed(2);
    currentShift.locationRatingOut = locationRatingOut;
    currentShift.minutesBetween = isNaN(minutesBetween) ? 0 : minutesBetween;
    currentShift.hoursBetween = hoursBetween;

    await currentShift.save();

    if (!activeSession.clockIds.some((id) => id.toString() === currentShift._id.toString())) {
      activeSession.clockIds.push(currentShift._id);
    }

    if (clockOutType === 2 || clockOutType === 3) {
      try {
        const notificationField = clockOutType === 2
          ? "dates.$.lunchNotified"
          : "dates.$.breakNotified";

        await Schedule.updateOne(
          {
            officerId: userId,
            siteId: clientSiteId,
            "dates.startDateTime": { $lte: currentShift.inDate },
            "dates.endDateTime": { $gte: currentShift.inDate },
          },
          {
            $set: {
              [notificationField]: true,
            },
          }
        );

      } catch (err) {
        console.error(
          `Error updating ${clockOutType === 2 ? "lunchNotified" : "breakNotified"}:`,
          err
        );
      }
    }

    if (clockOutType === 1) {
      try {
        await Schedule.updateOne(
          {
            officerId: userId,
            siteId: clientSiteId,
            "dates.startDateTime": { $lte: currentShift.outDate },
            "dates.endDateTime": { $gte: currentShift.outDate },
          },
          {
            $set: {
              "dates.$.clockOutNotified": true,
            },
          },
        );
      } catch (err) {
        console.error("Error updating clockOutNotified:", err);
      }

      activeSession.lastActivity = new Date();
      activeSession.lastClockType = clockTypeString;
      activeSession.isActive = false;
      await activeSession.save();

      socket.getInstance().activeOfficers.delete(userId);
    } else {
      activeSession.lastActivity = new Date();
      activeSession.lastClockType = clockTypeString;
      await activeSession.save();
    }

    if (clockOutType === 1) {
      let shiftStart = null;
      if (activeSession.clockIds && activeSession.clockIds.length > 0) {
        shiftStart = await ClockInOut.findById(activeSession.clockIds[0]);
      }

      if (!shiftStart) {
        shiftStart = await ClockInOut.findOne({
          userId,
          clientSiteId,
          clockInType: 1,
          isComplete: true,
          inDate: { $lte: currentShift.outDate },
        }).sort({ inDate: -1 });
      }

      if (!shiftStart) {
        return res.status(400).json({
          success: false,
          message: "Shift start not found",
        });
      }

      const timesheetClockIds = [...activeSession.clockIds];
      if (!timesheetClockIds.some((id) => id.toString() === currentShift._id.toString())) {
        timesheetClockIds.push(currentShift._id);
      }

      const totalMinutes = await calculateTotalMinutes(
        clientSiteId,
        shiftStart,
        currentShift,
        timesheetClockIds
      );

      const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

      await TimeSheet.findOneAndUpdate(
        { clockInOutId: currentShift._id },
        {
          userId,
          clientSiteId,
          clockInOutId: currentShift._id,
          startDateTime: shiftStart.inDateLocal,
          endDateTime: currentShift.outDateLocal,
          totalHours,
          clockIds: timesheetClockIds,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      sendClockOutEmail(userId, clientSiteId, outLocal, totalHours);
    }

    socket.getIO().to("admin-room").emit("officer-clocked-out", {
      officerId: userId,
      siteId: clientSiteId,
      timestamp: new Date(),
      clockOutType,
      outLatitude,
      outLongitude,
    });

    socket.getIO().to("admin-room").emit("officer-left-site", {
      officerId: userId,
      siteId: clientSiteId,
    });

    socket.getInstance().sendActiveOfficersToAdmin();

    return res.status(200).json({
      success: true,
      message: actionMessage,
      data: currentShift,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getActiveSession = async (req, res) => {
  const { userId, siteId } = req.params;
  try {
    const activeSession = await ActiveSession.findOne({
      clientSiteId: siteId,
      userId,
      isActive: true,
    }).populate("clockInOutId");

    if (!activeSession) {
      return res.status(200).json({
        success: true,
        hasActiveSession: false,
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      hasActiveSession: true,
      data: {
        shift: activeSession.clockInOutId,
        sessionToken: activeSession.sessionToken,
        lastClockType: activeSession.lastClockType,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      error,
    });
  }
};

module.exports.getClockInOut = async (req, res) => {
  try {
    const userId = req.info._id;
    const { clientSiteId } = req.params;

    const getData = await ClockInOut.find({
      clientSiteId: clientSiteId,
      userId,
    });

    if (!getData || getData.length === 0) {
      response.success = true;
      response.message = "Data Not Found.";
      response.data = null;
      return res.status(200).json(response);
    } else {
      response.success = true;
      response.message = "Data retrieved Successfully.";
      response.data = getData;
      return res.status(200).json(response);
    }
  } catch (error) {
    console.log(error);
    response.success = false;
    response.message = "Internal Server Error.";
    response.data = null;
    return res.status(500).json(response);
  }
};

module.exports.getAll = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    const skip = (page - 1) * limit;

    const count = await ClockInOut.countDocuments();

    const getData = await ClockInOut.aggregate([
      {
        $addFields: {
          inDateLocalParsed: { $toDate: "$inDateLocal" },
        },
      },
      {
        $sort: { inDateLocalParsed: -1 },
      },
      {
        $skip: skip,
      },
      {
        $limit: limit,
      },
      {
        $lookup: {
          from: "sites",
          localField: "clientSiteId",
          foreignField: "_id",
          as: "clientSite",
        },
      },
      { $unwind: { path: "$clientSite", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "officers",
          localField: "outgoingOfficerId",
          foreignField: "_id",
          as: "outgoingOfficer",
        },
      },
      { $unwind: { path: "$outgoingOfficer", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "clients",
          localField: "user.clientId",
          foreignField: "_id",
          as: "userClient",
        },
      },
      { $unwind: { path: "$userClient", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          userId: {
            _id: "$user._id",
            firstName: "$user.firstName",
            lastName: "$user.lastName",
            userName: "$user.userName",
            employeeNumber: "$user.employeeNumber",
            clientId: {
              _id: "$userClient._id",
              companyName: "$userClient.companyName",
            },
          },
          clientSiteId: {
            _id: "$clientSite._id",
            siteName: "$clientSite.siteName",
          },
          outgoingOfficerId: {
            _id: "$outgoingOfficer._id",
            firstName: "$outgoingOfficer.firstName",
            lastName: "$outgoingOfficer.lastName",
            userName: "$outgoingOfficer.userName",
            employeeNumber: "$outgoingOfficer.employeeNumber",
          },
          inDateLocal: 1,
          outDateLocal: 1,
          inDate: 1,
          outDate: 1,
          day: 1,
          isComplete: 1,
          deviceType: 1,
          minutesBetween: 1,
          hoursBetween: 1,
          latitude: 1,
          longitude: 1,
          outLatitude: 1,
          outLongitude: 1,
          distance: 1,
          distanceOutTime: 1,
          locationRatingIn: 1,
          locationRatingOut: 1,
          clockInType: 1,
          clockOutType: 1,
          addBy: 1,
          post: 1,
          equipments: 1,
          is_updated: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    ]);

    if (!getData.length) {
      return res.status(200).json({
        success: true,
        msg: "No Clock In Out Data Found",
        data: null,
        count: 0,
        currentPage: page,
        totalPages: 0,
      });
    }

    return res.status(200).json({
      success: true,
      msg: "Data retrieved successfully",
      data: getData,
      count,
      currentPage: page,
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      msg: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getAllForUser = async (req, res) => {
  try {
    const userId = req.info._id;
    const { siteId } = req.params;
    const count = await ClockInOut.countDocuments({
      userId,
      clientSiteId: siteId,
    });
    const getData = await ClockInOut.find({ userId, clientSiteId: siteId })
      .sort({ createdAt: -1 })
      .populate({
        path: "clientSiteId",
        select: "siteName",
      })
      .populate({
        path: "userId",
        select: "firstName lastName userName employeeNumber clientId",
        populate: { path: "clientId", select: "companyName" },
      });

    const validData = getData.filter((record) => record.userId);

    if (!validData || validData.length === 0) {
      return res.status(200).json({
        success: true,
        msg: "No Clock In Out Data Found",
        data: null,
      });
    }

    const groupedData = validData.reduce((acc, record) => {
      const userId = record.userId._id;
      if (!acc[userId]) {
        acc[userId] = {
          userId: record.userId,
          records: [],
          totalMinutes: 0,
        };
      }
      acc[userId].records.push(record);
      acc[userId].totalMinutes += record.minutesBetween || 0;
      return acc;
    }, {});

    const result = Object.values(groupedData).map((userData) => {
      const remainingMinutes = userData.totalMinutes % 60;
      return {
        userId: userData.userId,
        records: userData.records,
        totalMinutes: userData.totalMinutes,
        totalHours: formatHoursAndMinutesByMinutes(userData.totalMinutes),
        remainingMinutes,
      };
    });

    return res.status(200).json({
      success: true,
      msg: "Data retrieved successfully",
      data: result,
      count: count,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      msg: "Internal Server Error",
      data: null,
    });
  }
};

module.exports.filterClockInOut = async (req, res) => {
  try {
    const {
      clientId,
      clientSiteId,
      userId,
      type,
      fromDate,
      toDate,
      page,
      limit,
    } = req.body;
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 15;
    const skipNum = (pageNum - 1) * limitNum;

    let pipeline = [];
    let matchStage = {};

    const typeMap = {
      "start-shift": { clockInType: 1 },
      "end-shift": { clockOutType: 1 },
      "start-lunch": { clockOutType: 2 },
      "end-lunch": { clockInType: 2 },
      "start-break": { clockOutType: 3 },
      "end-break": { clockInType: 3 },
    };

    if (clientSiteId) {
      matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
    }

    if (userId) {
      matchStage.userId = new mongoose.Types.ObjectId(userId);
    }

    pipeline.push({
      $addFields: {
        localDate: {
          $dateToString: {
            date: { $toDate: "$inDateLocal" },
            format: "%Y-%m-%d",
            timezone: "America/Los_Angeles",
          },
        },
      },
    });

    let dateMatch = {};

    if (fromDate && toDate) {
      dateMatch.localDate = { $gte: fromDate, $lte: toDate };
    } else if (fromDate) {
      dateMatch.localDate = { $gte: fromDate };
    } else if (toDate) {
      dateMatch.localDate = { $lte: toDate };
    }

    if (Object.keys(dateMatch).length > 0) {
      pipeline.push({ $match: dateMatch });
    }

    pipeline.push({ $match: matchStage });

    if (type) {
      pipeline.push({
        $match: typeMap[type],
      });
    }

    pipeline.push({
      $addFields: {
        sortDate: { $toDate: "$inDateLocal" },
      },
    });

    pipeline.push({ $sort: { sortDate: -1 } });

    pipeline.push({
      $lookup: {
        from: "sites",
        localField: "clientSiteId",
        foreignField: "_id",
        as: "siteDetails",
      },
    });

    pipeline.push({
      $unwind: {
        path: "$siteDetails",
        preserveNullAndEmptyArrays: true,
      },
    });

    pipeline.push({
      $lookup: {
        from: "clients",
        localField: "siteDetails.clientId",
        foreignField: "_id",
        as: "clientDetails",
      },
    });

    pipeline.push({
      $unwind: {
        path: "$clientDetails",
        preserveNullAndEmptyArrays: true,
      },
    });

    if (clientId) {
      pipeline.push({
        $match: {
          "siteDetails.clientId": new mongoose.Types.ObjectId(clientId),
        },
      });
    }

    pipeline.push({
      $lookup: {
        from: "officers",
        localField: "userId",
        foreignField: "_id",
        as: "officerDetails",
      },
    });

    pipeline.push({
      $unwind: {
        path: "$officerDetails",
        preserveNullAndEmptyArrays: true,
      },
    });

    pipeline.push({
      $lookup: {
        from: "officers",
        localField: "outgoingOfficerId",
        foreignField: "_id",
        as: "outgoingOfficerDetails",
      },
    });

    pipeline.push({
      $unwind: {
        path: "$outgoingOfficerDetails",
        preserveNullAndEmptyArrays: true,
      },
    });

    pipeline.push({
      $project: {
        _id: 1,
        userId: {
          _id: "$officerDetails._id",
          firstName: "$officerDetails.firstName",
          lastName: "$officerDetails.lastName",
          userName: "$officerDetails.userName",
          employeeNumber: "$officerDetails.employeeNumber",
          clientId: {
            _id: "$clientDetails._id",
            companyName: "$clientDetails.companyName",
          },
        },
        clientSiteId: {
          _id: "$siteDetails._id",
          siteName: "$siteDetails.siteName",
        },
        outgoingOfficerId: {
          _id: "$outgoingOfficerDetails._id",
          firstName: "$outgoingOfficerDetails.firstName",
          lastName: "$outgoingOfficerDetails.lastName",
          userName: "$outgoingOfficerDetails.userName",
          employeeNumber: "$outgoingOfficerDetails.employeeNumber",
        },
        inDateLocal: 1,
        outDateLocal: 1,
        inDate: 1,
        outDate: 1,
        day: 1,
        isComplete: 1,
        deviceType: 1,
        minutesBetween: 1,
        hoursBetween: 1,
        latitude: 1,
        longitude: 1,
        outLatitude: 1,
        outLongitude: 1,
        distance: 1,
        distanceOutTime: 1,
        locationRatingIn: 1,
        locationRatingOut: 1,
        clockInType: 1,
        clockOutType: 1,
        addBy: 1,
        post: 1,
        equipments: 1,
        is_updated: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    });

    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [{ $skip: skipNum }, { $limit: limitNum }],
      },
    });

    const results = await ClockInOut.aggregate(pipeline);

    const clockInOutData = results[0]?.data || [];
    const dataCounts = results[0]?.metadata?.[0]?.total || 0;

    if (!clockInOutData.length) {
      return res.status(200).json({
        success: true,
        msg: "No Clock In Out Data Found",
        data: null,
        count: 0,
        currentPage: pageNum,
        totalPages: 0,
      });
    }

    return res.status(200).json({
      success: true,
      msg: "Data retrieved successfully",
      data: clockInOutData,
      count: dataCounts,
      currentPage: pageNum,
      totalPages: Math.ceil(dataCounts / limitNum),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

module.exports.clockAdd = async (req, res) => {
  const {
    userId,
    clientSiteId,
    inDateLocal,
    outDateLocal,
    clockInType,
    clockOutType,
    day,
    comment,
    post
  } = req.body;
  try {

    const nowPT = moment().tz(SITE_TZ);

    const siteData = await Site.findById(clientSiteId);
    if (!siteData) {
      return res.status(404).json({
        success: false,
        message: "Site not found.",
        data: null,
      });
    }

    if (clockInType === 1) {
      const unsignedRecord = await DisciplinaryAction.findOne({
        officerId: userId,
        $or: [
          { employeeSignature: { $exists: false } },
          { employeeSignature: null },
          { "employeeSignature.name": { $exists: false } },
          { "employeeSignature.name": null },
          { "employeeSignature.name": "" },
        ],
      });

      if (unsignedRecord) {
        return res.status(400).json({
          success: false,
          message: "Cannot add this shift because the officer has pending disciplinary action(s) that require their signature.",
          data: null,
        });
      }
    }

    if (inDateLocal && !clockInType) {
      return res.status(400).json({
        success: false,
        message: "Clock-in type is required to start a shift. Please choose one.",
        data: null,
      });
    }

    if (outDateLocal && !clockOutType) {
      return res.status(400).json({
        success: false,
        message: "Clock-out type is required to end a shift. Please choose one.",
        data: null,
      });
    }

    const inDateMoment = moment.tz(inDateLocal, SITE_TZ);
    const inDateUtc = inDateMoment.utc().toDate();

    let outDateMoment = null;
    let outDateUtc = null;
    let minutesBetween = 0;
    let hoursBetween = "";

    if (outDateLocal) {
      outDateMoment = moment.tz(outDateLocal, SITE_TZ);
      outDateUtc = outDateMoment.utc().toDate();

      if (outDateMoment.isSameOrBefore(inDateMoment)) {
        return res.status(400).json({
          success: false,
          message: "Out date and time must be after in date and time.",
          data: null,
        });
      }

      const diffMs = outDateUtc - inDateUtc;
      minutesBetween = Math.floor(diffMs / (1000 * 60));
      hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);
    }

    if (clockOutType === 1 && outDateUtc) {

      const MAX_DATE = new Date("9999-12-31");

      const newShiftStart = inDateUtc;
      const newShiftEnd = outDateUtc;

      const existingEntries = await ClockInOut.find({
        userId,
        clockOutType: 1,
        outDate: { $ne: null },
      });

      const hasOverlap = existingEntries.some((entry) => {

        const existingStart = entry.inDate;
        const existingEnd = entry.outDate || MAX_DATE;
        return (
          newShiftStart < existingEnd &&
          newShiftEnd > existingStart
        );
      });

      if (hasOverlap) {
        return res.status(400).json({
          success: false,
          message: "This timesheet entry overlaps with an existing shift for the officer. Please review the clock entries and try again.",
          data: null,
        });
      }
    }

    if (!outDateLocal) {
      const activeSession = await ActiveSession.findOne({
        userId,
        isActive: true,
      });

      if (clockInType === 1) {
        if (activeSession) {
          if (
            activeSession.clientSiteId.toString() ===
            clientSiteId.toString()
          ) {
            return res.status(400).json({
              success: false,
              message: "Officer already has an ongoing shift at this site.",
              data: null,
            });
          }

          return res.status(400).json({
            success: false,
            message:
              "Officer already has an ongoing shift at a different site. Complete it before starting a new shift.",
            data: null,
          });
        }
      }

      if ([2, 3].includes(clockInType)) {
        if (!activeSession) {
          return res.status(400).json({
            success: false,
            message: "No active shift found. Please start a shift before ending lunch or break.",
            data: null,
          });
        }

        if (
          activeSession.clientSiteId.toString() !==
          clientSiteId.toString()
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Officer has an active shift at a different site.",
            data: null,
          });
        }
      }
    }

    if (post && String(post).trim() !== "" && !outDateLocal && clockInType === 1) {
      const existingSessions = await ActiveSession.find({
        clientSiteId,
        isActive: true,
        userId: { $ne: userId },
      })
        .populate("userId", "firstName lastName")
        .populate("clockIds", "post")
        .populate("clockInOutId", "post");

      for (const session of existingSessions) {
        const clockRecords = [
          ...(Array.isArray(session.clockIds) ? session.clockIds : []),
          session.clockInOutId,
        ].filter(Boolean);

        const matchingClock = clockRecords.find(
          (clock) =>
            clock &&
            clock.post &&
            String(clock.post).trim().toLowerCase() === String(post).trim().toLowerCase()
        );

        if (matchingClock) {
          const officerName = session.userId
            ? `${session.userId.firstName || ""} ${session.userId.lastName || ""}`.trim()
            : "Another officer";

          return res.status(400).json({
            success: false,
            message: `${officerName} is already clocked in at ${post} post.`,
            data: null,
          });
        }
      }
    }

    const newClockIn = new ClockInOut({
      userId,
      clientSiteId,
      inDate: inDateUtc,
      inDateLocal,
      outDate: outDateUtc,
      outDateLocal: outDateLocal || null,
      clockInType,
      clockOutType: outDateLocal ? clockOutType : null,
      isComplete: !!outDateLocal,
      minutesBetween,
      hoursBetween,
      day,
      comment,
      addBy: "admin",
      post
    });

    await newClockIn.save();

    const isCompleteShift = Boolean(outDateLocal && clockInType === 1 && clockOutType === 1);

    if (isCompleteShift) {
      const totalMinutes = await calculateTotalMinutes(
        clientSiteId,
        newClockIn,
        newClockIn,
        [newClockIn._id]
      );
      const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

      await TimeSheet.create({
        userId,
        clientSiteId,
        clockInOutId: newClockIn._id,
        clockIds: [newClockIn._id],
        startDateTime: newClockIn.inDateLocal,
        endDateTime: newClockIn.outDateLocal,
        totalMinutes,
        totalHours,
        officerApproval: "Pending",
      });
    } else {
      const activeSessionForClock = await ActiveSession.findOne({
        userId,
        clientSiteId,
        isActive: true,
      });

      if (activeSessionForClock) {
        let lastClockType = activeSessionForClock.lastClockType;

        if (clockInType === 2) {
          lastClockType = "end-lunch";
        } else if (clockInType === 3) {
          lastClockType = "end-break";
        } else if (clockOutType === 2) {
          lastClockType = "start-lunch";
        } else if (clockOutType === 3) {
          lastClockType = "start-break";
        } else if (clockOutType === 1) {
          lastClockType = "end-shift";
        } else if (clockInType === 1) {
          lastClockType = "start-shift";
        }

        await ActiveSession.updateOne(
          { _id: activeSessionForClock._id },
          {
            $addToSet: { clockIds: newClockIn._id },
            $set: {
              lastClockType,
              lastActivity: new Date(),
            },
          }
        );
      }

      if (!outDateLocal && clockInType === 1) {
        const sessionToken = generateSessionToken();

        const newSession = new ActiveSession({
          userId,
          clockInOutId: newClockIn._id,
          clientSiteId,
          sessionToken,
          isActive: true,
          lastClockType: "start-shift",
          lastActivity: new Date(),
          clockIds: [newClockIn._id],
        });

        await newSession.save();

        newClockIn.sessionToken = sessionToken;
      }

      if (clockOutType === 1 && outDateUtc) {
        await createOrUpdateTimeSheet({
          userId,
          clientSiteId,
          endClock: newClockIn,
        });

        await ActiveSession.updateMany(
          { userId, clientSiteId, isActive: true },
          { isActive: false, lastClockType: "end-shift" },
        );
      }
    }

    res.status(201).json({
      success: true,
      message: "Submitted Successfully.",
      data: newClockIn,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Internal Server Error.", error, data: null });
  }
};

// const targetDate = inDateLocal.split("T")[0];

// const schedule = await Schedule.findOne({
//   officerId: userId,
//   siteId: clientSiteId,
//   $expr: {
//     $in: [
//       targetDate,
//       {
//         $map: {
//           input: "$dates",
//           as: "d",
//           in: {
//             $dateToString: {
//               format: "%Y-%m-%d",
//               date: "$$d.date",
//             },
//           },
//         },
//       },
//     ],
//   },
// });

// if (!schedule) {
//   return res.status(400).json({
//     success: false,
//     message: "Officer is not scheduled for this site on this date.",
//     data: null,
//   });
// }

module.exports.updateClock = async (req, res) => {
  const { _id } = req.params;
  const { inDateLocal, outDateLocal, clockInType, clockOutType, day, comment, post } = req.body;

  try {
    const clock = await ClockInOut.findById(_id);
    if (!clock) {
      return res.status(404).json({
        success: false,
        message: "Clock record not found.",
        data: null,
      });
    }

    const wasEndShift = clock.clockOutType === 1 && !!clock.outDate;

    if (outDateLocal && (clockOutType === undefined || clockOutType === null)) {
      return res.status(400).json({
        success: false,
        message:
          "Clock-out type is required to update the record. Please choose one.",
        data: null,
      });
    }

    const finalInLocal = inDateLocal || clock.inDateLocal;
    const inMoment = moment.tz(finalInLocal, SITE_TZ);
    const inDateUtc = inMoment.utc().toDate();

    let outMoment = null;
    let outDateUtc = null;
    let minutesBetween = clock.minutesBetween || 0;
    let hoursBetween = clock.hoursBetween || "";

    if (outDateLocal) {
      outMoment = moment.tz(outDateLocal, SITE_TZ);

      if (outMoment.isSameOrBefore(inMoment)) {
        return res.status(400).json({
          success: false,
          message: "Out date must be after in date.",
          data: null,
        });
      }

      outDateUtc = outMoment.utc().toDate();

      const diffMs = outDateUtc - inDateUtc;
      minutesBetween = Math.floor(diffMs / (1000 * 60));
      hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);
    }

    clock.inDateLocal = finalInLocal;
    clock.inDate = inDateUtc;

    if (outDateLocal) {
      clock.outDateLocal = outDateLocal;
      clock.outDate = outDateUtc;
      clock.minutesBetween = minutesBetween;
      clock.hoursBetween = hoursBetween;
      clock.isComplete = true;
    }

    if (clockInType !== undefined) clock.clockInType = clockInType;
    if (clockOutType !== undefined) clock.clockOutType = clockOutType;
    if (day) clock.day = day;
    if (comment) clock.comment = comment;
    if (post !== undefined) clock.post = post;

    clock.is_updated = true;

    await clock.save();

    const isEndShift = clock.clockOutType === 1 && !!clock.outDate;

    let existingTimeSheet = await TimeSheet.findOne({
      $or: [
        { clockInOutId: clock._id },
        { clockIds: clock._id }
      ]
    });

    if (existingTimeSheet) {
      const clockDate = moment.tz(clock.inDateLocal || inDateUtc, SITE_TZ);
      const sheetDate = existingTimeSheet.startDateTime ? moment.tz(existingTimeSheet.startDateTime, SITE_TZ) : null;
      const isSameShiftDate = sheetDate && Math.abs(clockDate.diff(sheetDate, "hours")) < 36;

      if (!isSameShiftDate) {
        await TimeSheet.updateOne(
          { _id: existingTimeSheet._id },
          { $pull: { clockIds: clock._id } }
        );
        existingTimeSheet = null;
      }
    }

    if (existingTimeSheet) {
      const clocks = await ClockInOut.find({ _id: { $in: existingTimeSheet.clockIds } }).sort({ inDate: 1 });
      if (clocks.length > 0) {
        const shiftStart = clocks.find(c => c.clockInType === 1) || clocks[0];
        const endClock = [...clocks].reverse().find(c => c.clockOutType === 1) || clocks[clocks.length - 1];

        const totalMinutes = await calculateTotalMinutes(clock.clientSiteId, shiftStart, endClock, existingTimeSheet.clockIds);
        const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

        existingTimeSheet.startDateTime = shiftStart.inDateLocal;
        existingTimeSheet.endDateTime = endClock.outDateLocal;
        existingTimeSheet.totalMinutes = totalMinutes;
        existingTimeSheet.totalHours = totalHours;
        existingTimeSheet.clientSiteId = clock.clientSiteId;
        existingTimeSheet.userId = clock.userId;
        existingTimeSheet.clockInOutId = endClock._id;
        existingTimeSheet.post = clock.post;
        await existingTimeSheet.save();
      }
    }

    const activeSession = await ActiveSession.findOne({
      userId: clock.userId,
      clientSiteId: clock.clientSiteId,
      isActive: true,
      clockIds: clock._id,
    });

    if (activeSession) {
      if (!activeSession.clockIds.some((id) => id.equals(clock._id))) {
        activeSession.clockIds.push(clock._id);
      }

      activeSession.lastActivity = new Date();

      if (isEndShift && !existingTimeSheet) {
        await createOrUpdateTimeSheet({
          userId: clock.userId,
          clientSiteId: clock.clientSiteId,
          endClock: clock,
        });

        if (!wasEndShift) {
          activeSession.isActive = false;
          activeSession.lastClockType = "end-shift";
        }
      }

      await activeSession.save();
    } else if (isEndShift && !existingTimeSheet) {
      await createOrUpdateTimeSheet({
        userId: clock.userId,
        clientSiteId: clock.clientSiteId,
        endClock: clock,
      });
    }

    if (!wasEndShift && isEndShift && socket) {
      socket.getInstance().activeOfficers.delete(clock.userId.toString());
      socket.getInstance().sendActiveOfficersToAdmin();
    }

    return res.status(200).json({
      success: true,
      message: "Clock record updated successfully.",
      data: clock,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.clockRecordDelete = async (req, res) => {
  const { clockId } = req.params;
  try {
    const clockEntry = await ClockInOut.findById(clockId);
    if (!clockEntry) {
      return res.status(404).json({
        success: false,
        message: "Clock entry not found",
      });
    }

    const { userId, clientSiteId } = clockEntry;

    const session = await ActiveSession.findOne({
      userId,
      clientSiteId,
      $or: [
        { clockInOutId: clockId },
        { clockIds: clockId },
      ],
    });

    if (session) {

      if (!session.deletedClockIds) {
        session.deletedClockIds = [];
      }

      if (
        !session.deletedClockIds.some(
          id => id.toString() === clockId.toString()
        )
      ) {
        session.deletedClockIds.push(clockId);
      }

      session.clockIds = session.clockIds.filter(
        id => id.toString() !== clockId.toString()
      );

      if (session.clockInOutId && session.clockInOutId.toString() === clockId.toString()) {
        session.clockInOutId = session.clockIds.length > 0 ? session.clockIds[0] : null;
      }

      if (session.clockIds.length === 0) {
        session.isActive = false;
        session.lastClockType = "end-shift";
        session.lastActivity = new Date();
      }

      await session.save();
    }

    const timeSheet = await TimeSheet.findOne({
      userId,
      clientSiteId,
      clockIds: clockId,
    });

    if (!timeSheet) {
      await ClockInOut.findByIdAndDelete(clockId);
      return res.status(200).json({
        success: true,
        message: "Clock entry deleted",
      });
    }

    if (timeSheet.clockIds.length === 1) {
      await ClockInOut.findByIdAndDelete(clockId);
      await TimeSheet.findByIdAndDelete(timeSheet._id);
      return res.status(200).json({
        success: true,
        message: "Clock entry and timesheet deleted",
      });
    }

    const allClockEntries = await ClockInOut.find({
      _id: { $in: timeSheet.clockIds },
    });

    const remainingClocks = allClockEntries
      .filter((entry) => entry._id.toString() !== clockId)
      .sort((a, b) => new Date(a.inDate) - new Date(b.inDate));

    const remainingClockIds = remainingClocks.map((c) => c._id);
    const firstClockEntry = remainingClocks[0];
    const lastClockEntry = remainingClocks[remainingClocks.length - 1];

    const totalMinutes = await calculateTotalMinutes(
      timeSheet.clientSiteId,
      firstClockEntry,
      lastClockEntry,
      remainingClockIds
    );

    timeSheet.clockIds = remainingClockIds;
    timeSheet.totalMinutes = totalMinutes;
    timeSheet.totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

    if (remainingClockIds.length > 0) {
      const latestClock = lastClockEntry;

      if (latestClock) {
        if (latestClock.outDateLocal) {
          timeSheet.endDateTime = latestClock.outDateLocal;
        }
        timeSheet.clockInOutId = latestClock._id;
      }
    }

    await timeSheet.save();
    await ClockInOut.findByIdAndDelete(clockId);

    return res.status(200).json({
      success: true,
      message: "Clock entry deleted and timesheet updated",
      data: timeSheet,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

module.exports.officersAttendenceFilter = async (req, res) => {
  try {
    const { startDate, endDate, userIds } = req.body;

    const matchFilter = {
      inDate: {
        $gte: new Date(new Date(startDate).setHours(23, 59, 59, 999)),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)),
      },
    };

    if (userIds && userIds.length > 0) {
      matchFilter.userId = {
        $in: userIds.map((id) => new mongoose.Types.ObjectId(id)),
      };
    }

    const pipeline = [
      {
        $match: matchFilter,
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "officerDetails",
        },
      },
      {
        $unwind: "$officerDetails",
      },
      {
        $group: {
          _id: "$userId",
          userName: { $first: "$officerDetails.userName" },
          firstName: { $first: "$officerDetails.firstName" },
          lastName: { $first: "$officerDetails.lastName" },
          employeeNumber: { $first: "$officerDetails.employeeNumber" },
          totalHours: { $sum: "$hoursBetween" },
          overTime: { $sum: "N/A" },
          overTime2: { $sum: "N/A" },
        },
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          userName: 1,
          firstName: 1,
          lastName: 1,
          employeeNumber: 1,
          totalHours: 1,
          overTime: 1,
          overTime2: 1,
        },
      },
    ];

    const result = await ClockInOut.aggregate(pipeline);
    return res.status(200).json({
      success: true,
      msg: "data retrived successfully.",
      data: result,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, msg: "Internal server error." });
  }
};

module.exports.getUserAttendance = async (req, res) => {
  try {
    const { userId } = req.params;

    const pipeline = [
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "userId",
          foreignField: "_id",
          as: "userDetails",
        },
      },
      {
        $unwind: "$userDetails",
      },
      {
        $group: {
          _id: "$userId",
          userName: { $first: "$userDetails.userName" },
          firstName: { $first: "$userDetails.firstName" },
          lastName: { $first: "$userDetails.lastName" },
          employeeNumber: { $first: "$userDetails.employeeNumber" },
          overtimePaidWeekly: { $first: "$userDetails.overtimePaidWeekly" },
          overtimePaidDaily: { $first: "$userDetails.overtimePaidDaily" },
          overtime2PaidDaily: { $first: "$userDetails.overtime2PaidDaily" },
          apply7ConsecDayRule: { $first: "$userDetails.apply7ConsecDayRule" },
          payRate: { $first: "$userDetails.payRate" },
          payRateOvertime: { $first: "$userDetails.payRateOvertime" },
          payRateOvertime2: { $first: "$userDetails.payRateOvertime2" },
          totalHours: { $sum: "$hoursBetween" },
          attendanceData: {
            $push: {
              inDateLocal: "$inDateLocal",
              day: "$day",
              hoursBetween: "$hoursBetween",
              overTime: { $sum: "N/A" },
              overTime2: { $sum: "N/A" },
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          userName: 1,
          firstName: 1,
          lastName: 1,
          employeeNumber: 1,
          overtimePaidWeekly: 1,
          overtimePaidDaily: 1,
          overtime2PaidDaily: 1,
          apply7ConsecDayRule: 1,
          payRate: 1,
          payRateOvertime: 1,
          payRateOvertime2: 1,
          totalHours: 1,
          attendanceData: 1,
        },
      },
      {
        $sort: { day: 1 },
      },
    ];

    const result = await ClockInOut.aggregate(pipeline);

    if (!result.length) {
      return res
        .status(200)
        .json({ success: false, msg: "data found for this user." });
    }

    return res.status(200).json({
      success: true,
      msg: "data retrieved successfully.",
      data: result,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, msg: "Internal server error." });
  }
};

function haversineDistance(lat1, lon1, lat2, lon2) {
  const toRad = (angle) => (angle * Math.PI) / 180;
  const R = 6371 * 1000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

module.exports.checkOfficerLocation = async (req, res) => {
  try {
    const { userId, siteId, latitude, longitude } = req.body;

    const nowPT = moment().tz("America/Los_Angeles");

    const now = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss")).toDate();

    const activeShift = await ClockInOut.findOne({
      userId,
      clientSiteId: siteId,
      isComplete: false,
    });

    if (!activeShift)
      return res
        .status(400)
        .json({ success: false, message: "No active shift found." });

    if (activeShift.clockInType === 2 || activeShift.clockInType === 3) {
      return res.status(200).json({
        success: true,
        message: "Officer on lunch/break.",
      });
    }

    const site = await Site.findById(siteId);

    const siteLat = site.geofenceCenter.latitude;
    const siteLon = site.geofenceCenter.longitude;
    const radius = site.geofenceRadius;

    const distance = haversineDistance(latitude, longitude, siteLat, siteLon);
    const date = new Date().toISOString();

    if (distance > radius) {
      const schedule = await Schedule.findOne({
        officerId: userId,
        siteId: siteId,
      });

      let isScheduleEnded = false;

      if (schedule && schedule.dates?.length) {
        const todayStr = moment(now).format("YYYY-MM-DD");

        const todaySchedule = schedule.dates.find((d) => {
          return moment(d.date).format("YYYY-MM-DD") === todayStr;
        });

        if (todaySchedule && now > new Date(todaySchedule.endDateTime)) {
          isScheduleEnded = true;
        }
      }

      if (isScheduleEnded) {
        await ActiveSession.findOneAndUpdate(
          {
            userId,
            clientSiteId: siteId,
            isActive: true,
          },
          {
            isActive: false,
            lastActivity: now,
          },
        );
      }
    }

    if (distance > radius) {
      const alert = await ShiftAlert.create({
        clockId: activeShift._id,
        officerId: userId,
        siteId,
        now,
        distanceFromSite: distance.toFixed(2),
        location: { latitude, longitude },
        message: `Officer not at site (Distance: ${distance.toFixed(2)}m, Allowed: ${radius}m)`,
      });

      const officer = await Officer.findById(userId);
      const officerName = officer
        ? officer.firstName + (officer.lastName ? ` ${officer.lastName}` : "")
        : "N/A";

      const notificationTitle = `Officer Left Site - ${officerName}`;
      const notificationMessage = `${officerName} left ${site.siteName || "N/A"
        }. Distance: ${distance.toFixed(1)}m (Allowed: ${radius}m)`;

      try {
        await NotificationService.createNotification({
          title: notificationTitle,
          message: notificationMessage,
          type: "officer_left_site",
          officerId: userId,
          siteId,
        });

        const adminUsers = await Officer.find({
          role: { $in: ["admin", "superadmin"] },
        }).select("_id");

        if (adminUsers.length) {
          await NotificationService.sendToMultipleUsers(
            adminUsers.map((admin) => admin._id),
            notificationTitle,
            notificationMessage,
            {
              type: "officer_left_site",
              alertId: alert._id.toString(),
              officerId: userId.toString(),
              siteId: siteId.toString(),
            },
          );
        }
      } catch (notificationError) {
        console.error("Officer location notification error:", notificationError);
      }

      await sendOfficerLeftSiteEmail({
        officerName,
        siteName: site.siteName || "N/A",
        distance,
        allowedRadius: radius,
        timestamp: now,
      });

      return res.status(200).json({
        success: true,
        message: "Alert triggered: Officer not at site location.",
        alert,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Officer within site radius.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports.getOfficerLocationAlerts = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 15, 1);
    const skip = (page - 1) * limit;

    const [alerts, count] = await Promise.all([
      ShiftAlert.find()
        .populate("officerId", "firstName lastName")
        .populate("siteId", "siteName geofenceCenter geofenceRadius")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ShiftAlert.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      message: "Officers location alerts retrieved successfully.",
      data: alerts,
      count,
      currentPage: page,
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports.getOfficersOnSite = async (req, res) => {
  try {
    const activeShifts = await ClockInOut.find({ isComplete: false })
      .populate("userId", "firstName lastName")
      .populate("clientSiteId", "siteName geofenceCenter geofenceRadius");

    res.status(200).json({
      success: true,
      message: "Officers on site retrieved successfully.",
      data: activeShifts,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
