const response = require('../services/response');
const ClockInOut = require("../models/clockInOutModel");
const Schedule = require("../models/scheduleModel");
const Site = require("../models/sitesModel");
const ShiftAlert = require("../models/shiftAlertModel");
const Officer = require("../models/officersModel");
const TimeSheet = require("../models/timesheetModel");
const ActiveSession = require('../models/activeStatusModel');
const haversine = require('haversine');
const mongoose = require("mongoose");
const moment = require('moment-timezone');
const SITE_TZ = "America/Los_Angeles";
const { sendOfficerLeftSiteEmail, sendClockInEmail, sendClockOutEmail } = require('../services/emailService');
const socket = require('../services/socketManager');
const { formatHoursAndMinutes, formatHoursAndMinutesByMinutes, generateSessionToken } = require('../services/helper');

function getClockInTypeString(type) {
    switch (type) {
        case 1: return "start-shift";
        case 2: return "end-lunch";
        case 3: return "end-break";
        default: return "unknown";
    }
}

function getClockOutTypeString(type) {
    switch (type) {
        case 1: return "end-shift";
        case 2: return "start-lunch";
        case 3: return "start-break";
        default: return "unknown";
    }
}

function getActionMessage(clockInType) {
    switch (clockInType) {
        case 1: return "Shift started";
        case 2: return "Lunch break started";
        case 3: return "Break started";
        default: return "Action completed";
    }
}

module.exports.startShift = async (req, res) => {
    const { userId, clientSiteId, clockInType, latitude, longitude, deviceType, sessionToken } = req.body;
    try {
        const nowUtc = new Date();
        const localTime = moment.tz(nowUtc, SITE_TZ);
        const day = localTime.format('dddd');

        const siteData = await Site.findById(clientSiteId);
        if (!siteData) {
            return res.status(404).json({
                success: false,
                message: "Site not found.",
                data: null
            });
        }

        const siteLatitude = siteData.geofenceCenter.latitude;
        const siteLongitude = siteData.geofenceCenter.longitude;
        const geofenceRadius = siteData.geofenceRadius;

        const start = { latitude: parseFloat(latitude), longitude: parseFloat(longitude) };
        const end = { latitude: siteLatitude, longitude: siteLongitude };
        const distance = haversine(start, end, { unit: 'meter' });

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
                data: null
            });
        }

        const clockTypeString = getClockInTypeString(clockInType);
        const actionMessage = getActionMessage(clockInType);

        if (clockInType === 1) {
            const activeSession = await ActiveSession.findOne({
                userId,
                isActive: true
            });

            if (activeSession) {
                if (activeSession.clientSiteId.toString() === clientSiteId) {
                    return res.status(400).json({
                        success: false,
                        message: "You have already started a shift at this site.",
                        data: null
                    });
                } else {
                    return res.status(400).json({
                        success: false,
                        message: "You already have an ongoing shift at a different site. Complete it before starting a new shift.",
                        data: null
                    });
                }
            }

            const newClockIn = new ClockInOut({
                userId,
                clientSiteId,
                inDate: nowUtc.toISOString(),
                inDateLocal: localTime.format(),
                isComplete: false,
                minutesBetween: 0,
                clockInType: 1,
                deviceType,
                latitude,
                longitude,
                day,
                distance: distance.toFixed(2),
                locationRatingIn
            });

            await newClockIn.save();

            //Live event for admin
            const populatedClockIn = await ClockInOut.findById(newClockIn._id)
                .populate('userId', 'firstName')
                .populate('clientSiteId', 'siteName geofenceCenter');
            if (socket) {
                socket.getIO().to('admin-room').emit('new-clock-in', {
                    officerId: userId,
                    clockInData: populatedClockIn,
                    timestamp: new Date()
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
                lastClockType: clockTypeString
            });

            await activeSessionData.save();

            const todayStart = localTime.clone().startOf("day").toDate();
            const todayEnd = localTime.clone().endOf("day").toDate();

            const schedule = await Schedule.findOne({
                officerId: userId,
                siteId: clientSiteId,
                "dates.date": { $gte: todayStart, $lte: todayEnd }
            });

            if (schedule) {
                const dateObj = schedule.dates.find(d =>
                    moment(d.date).isSame(localTime, "day")
                );

                if (dateObj) {
                    await Schedule.updateOne(
                        { _id: schedule._id, "dates._id": dateObj._id },
                        { $set: { "dates.$.lateNotified": true } }
                    );
                }
            }

            if (clockInType === 1) {
                sendClockInEmail(userId, clientSiteId, localTime);
            }

            const responseData = {
                ...newClockIn.toObject(),
                sessionToken: newSessionToken
            };

            res.status(201).json({
                success: true,
                message: actionMessage,
                data: responseData
            });

        } else {
            if (!sessionToken) {
                return res.status(400).json({
                    success: false,
                    message: "Session token is required to start lunch or break.",
                    data: null
                });
            }

            const activeSession = await ActiveSession.findOne({
                userId,
                isActive: true,
                sessionToken: sessionToken
            }).populate('clockInOutId');

            if (!activeSession) {
                return res.status(400).json({
                    success: false,
                    message: "No active shift found. Please start a shift first.",
                    data: null
                });
            }

            const newClockIn = new ClockInOut({
                userId,
                clientSiteId,
                inDate: nowUtc.toISOString(),
                inDateLocal: localTime.format(),
                isComplete: false,
                minutesBetween: 0,
                clockInType,
                deviceType,
                latitude,
                longitude,
                day,
                distance: distance.toFixed(2),
                locationRatingIn
            });

            await newClockIn.save();

            activeSession.clockInOutId = newClockIn._id;
            activeSession.lastActivity = new Date();
            activeSession.lastClockType = clockTypeString;
            await activeSession.save();

            const responseData = {
                ...newClockIn.toObject(),
                sessionToken: activeSession.sessionToken
            };

            res.status(201).json({
                success: true,
                message: actionMessage,
                data: responseData
            });
        }
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error,
            data: null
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
    sessionToken
  } = req.body;

  try {
    const activeSession = await ActiveSession.findOne({
      userId,
      isActive: true,
      sessionToken
    }).populate("clockInOutId");

    if (!activeSession) {
      return res.status(400).json({
        success: false,
        message: "No active shift found or session expired",
        data: null
      });
    }

    const currentShift = activeSession.clockInOutId;

    const siteData = await Site.findById(clientSiteId);
    if (!siteData) {
      return res.status(404).json({
        success: false,
        message: "Site not found.",
        data: null
      });
    }

    const start = {
      latitude: parseFloat(outLatitude),
      longitude: parseFloat(outLongitude)
    };
    const end = {
      latitude: siteData.geofenceCenter.latitude,
      longitude: siteData.geofenceCenter.longitude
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
        data: null
      });
    }

    const clockTypeString = getClockOutTypeString(clockOutType);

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

    if (clockOutType === 1) {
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
      const startShift = await ClockInOut.findOne({
        userId,
        clientSiteId,
        clockInType: 1
      }).sort({ createdAt: -1 });

      if (startShift) {
        await TimeSheet.create({
          userId,
          clientSiteId,
          clockInOutId: currentShift._id,
          startDateTime: startShift.inDateLocal,
          endDateTime: currentShift.outDateLocal,
          totalHours: hoursBetween
        });

        sendClockOutEmail(
          userId,
          clientSiteId,
          outLocal,
          hoursBetween
        );
      }
    }
    socket.getIO().to("admin-room").emit("officer-clocked-out", {
      officerId: userId,
      siteId: clientSiteId,
      timestamp: new Date(),
      clockOutType,
      outLatitude,
      outLongitude
    });

    socket.getIO().to("admin-room").emit("officer-left-site", {
      officerId: userId,
      siteId: clientSiteId
    });

    socket.getInstance().sendActiveOfficersToAdmin();

    return res.status(200).json({
      success: true,
      message: "Shift ended successfully",
      data: currentShift
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null
    });
  }
};

// module.exports.endShift = async (req, res) => {
//     const { userId, clockOutType, clientSiteId, outLatitude, outLongitude, sessionToken } = req.body;

//     try {
//         const activeSession = await ActiveSession.findOne({
//             userId,
//             isActive: true,
//             sessionToken
//         }).populate('clockInOutId');

//         if (!activeSession) {
//             return res.status(400).json({
//                 success: false,
//                 message: "No active shift found or session expired",
//                 data: null
//             });
//         }

//         const currentShift = activeSession.clockInOutId;

//         const siteData = await Site.findById(clientSiteId);
//         if (!siteData) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Site not found.",
//                 data: null
//             });
//         }

//         const siteLatitude = siteData.geofenceCenter.latitude;
//         const siteLongitude = siteData.geofenceCenter.longitude;
//         const geofenceRadius = siteData.geofenceRadius;

//         const start = { latitude: parseFloat(outLatitude), longitude: parseFloat(outLongitude) };
//         const end = { latitude: siteLatitude, longitude: siteLongitude };
//         const distance = haversine(start, end, { unit: 'meter' });

//         let locationRatingOut;
//         if (distance <= 25) {
//             locationRatingOut = "Very Good";
//         } else if (distance <= 50) {
//             locationRatingOut = "Good";
//         } else {
//             locationRatingOut = "Average";
//         }

//         if (distance > geofenceRadius) {
//             return res.status(200).json({
//                 success: true,
//                 message: "You are not at the site location.",
//                 distance,
//                 data: null
//             });
//         }

//         const clockTypeString = getClockOutTypeString(clockOutType);

//         const nowUtc = new Date();
//         const localTime = moment.tz(nowUtc, SITE_TZ);

//         currentShift.outDate = nowUtc.toISOString();
//         currentShift.outDateLocal = localTime.format();
//         currentShift.isComplete = true;
//         currentShift.clockOutType = clockOutType;
//         currentShift.outLatitude = outLatitude;
//         currentShift.outLongitude = outLongitude;
//         currentShift.distanceOutTime = distance.toFixed(2);
//         currentShift.locationRatingOut = locationRatingOut;

//         // const inDate = new Date(currentShift.inDate);
//         const inDate = new Date(currentShift.inDateLocal);

//         const minutesBetween = Math.floor((nowUtc - inDate) / 60000);
//         const hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);

//         currentShift.minutesBetween = isNaN(minutesBetween) ? 0 : minutesBetween;
//         currentShift.hoursBetween = hoursBetween;

//         await currentShift.save();

//         if (clockOutType === 1) {
//             activeSession.lastActivity = new Date();
//             activeSession.lastClockType = clockTypeString;
//             activeSession.isActive = false;
//             await activeSession.save();

//             socket.getInstance().activeOfficers.delete(userId);
//         } else {
//             activeSession.lastActivity = new Date();
//             activeSession.lastClockType = clockTypeString;
//             await activeSession.save();
//         }

//         if (clockOutType === 1) {
//             const startShift = await ClockInOut.findOne({
//                 userId,
//                 clientSiteId,
//                 clockInType: 1
//             }).sort({ createdAt: -1 });

//             if (startShift) {
//                 const startTime = moment(startShift.inDateLocal);
//                 const endTime = moment(currentShift.outDateLocal);
//                 const totalHours = formatHoursAndMinutes(startTime, endTime);

//                 await TimeSheet.create({
//                     userId,
//                     clientSiteId,
//                     clockInOutId: currentShift._id,
//                     startDateTime: startTime.format(),
//                     endDateTime: endTime.format(),
//                     totalHours: totalHours
//                 });

//                 sendClockOutEmail(userId, clientSiteId, localTime, totalHours);
//             }
//         }

//         // Live event for admin

//         socket.getIO().to("admin-room").emit("officer-clocked-out", {
//             officerId: userId,
//             siteId: clientSiteId,
//             timestamp: new Date(),
//             clockOutType,
//             outLatitude,
//             outLongitude,
//         });

//         socket.getIO().to("admin-room").emit("officer-left-site", {
//             officerId: userId,
//             siteId: clientSiteId
//         });

//         socket.getInstance().sendActiveOfficersToAdmin();

//         res.status(200).json({ success: true, message: "Shift ended successfully", data: currentShift });
//     } catch (error) {
//         console.log(error)
//         res.status(500).json({ success: false, message: "Internal Server Error.", error, data: null });
//     }
// };

module.exports.getActiveSession = async (req, res) => {
    const { userId, siteId } = req.params;
    try {
        const activeSession = await ActiveSession.findOne({
            clientSiteId: siteId,
            userId,
            isActive: true
        }).populate('clockInOutId');

        if (!activeSession) {
            return res.status(200).json({
                success: true,
                hasActiveSession: false,
                data: null
            });
        }

        res.status(200).json({
            success: true,
            hasActiveSession: true,
            data: {
                shift: activeSession.clockInOutId,
                sessionToken: activeSession.sessionToken,
                lastClockType: activeSession.lastClockType
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

module.exports.getClockInOut = async (req, res) => {
    try {
        const userId = req.info._id;
        const { clientSiteId } = req.params;

        const getData = await ClockInOut.find({ clientSiteId: clientSiteId, userId });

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
        console.log(error)
        response.success = false;
        response.message = "Internal Server Error.";
        response.data = null;
        return res.status(500).json(response);
    }
};

module.exports.getAll = async (req, res) => {
    try {
        const count = await ClockInOut.countDocuments();

        const getData = await ClockInOut.aggregate([
            {
                $addFields: {
                    inDateLocalParsed: { $toDate: "$inDateLocal" }
                }
            },
            {
                $sort: { inDateLocalParsed: -1 }
            },
            {
                $lookup: {
                    from: "sites",
                    localField: "clientSiteId",
                    foreignField: "_id",
                    as: "clientSite"
                }
            },
            { $unwind: { path: "$clientSite", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "officers",
                    localField: "userId",
                    foreignField: "_id",
                    as: "user"
                }
            },
            { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: "clients",
                    localField: "user.clientId",
                    foreignField: "_id",
                    as: "userClient"
                }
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
                            companyName: "$userClient.companyName"
                        }
                    },
                    clientSiteId: {
                        _id: "$clientSite._id",
                        siteName: "$clientSite.siteName"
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
                    is_updated: 1,
                    createdAt: 1,
                    updatedAt: 1
                }
            }
        ]);

        if (!getData.length) {
            return res.status(200).json({
                success: true,
                msg: "No Clock In Out Data Found",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            msg: "Data retrieved successfully",
            data: getData,
            count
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
        const count = await ClockInOut.countDocuments({ userId, clientSiteId: siteId });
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

        const validData = getData.filter(record => record.userId);

        if (!validData || validData.length === 0) {
            return res.status(200).json({
                success: true,
                msg: "No Clock In Out Data Found",
                data: null
            });
        }

        const groupedData = validData.reduce((acc, record) => {
            const userId = record.userId._id;
            if (!acc[userId]) {
                acc[userId] = {
                    userId: record.userId,
                    records: [],
                    totalMinutes: 0
                };
            }
            acc[userId].records.push(record);
            acc[userId].totalMinutes += record.minutesBetween || 0;
            return acc;
        }, {});

        const result = Object.values(groupedData).map(userData => {
            const remainingMinutes = userData.totalMinutes % 60;
            return {
                userId: userData.userId,
                records: userData.records,
                totalMinutes: userData.totalMinutes,
                totalHours: formatHoursAndMinutesByMinutes(userData.totalMinutes),
                remainingMinutes
            };
        });

        return res.status(200).json({
            success: true,
            msg: "Data retrieved successfully",
            data: result,
            count: count
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            msg: "Internal Server Error",
            data: null
        });
    }
};

module.exports.filterClockInOut = async (req, res) => {
    try {
        const { clientId, clientSiteId, userId, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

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
                        timezone: "America/Los_Angeles"
                    }
                }
            }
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

        pipeline.push({
            $addFields: {
                sortDate: { $toDate: "$inDateLocal" }
            }
        });

        pipeline.push({ $sort: { sortDate: -1 } });

        pipeline.push({
            $lookup: {
                from: 'sites',
                localField: 'clientSiteId',
                foreignField: '_id',
                as: 'siteDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$siteDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'clients',
                localField: 'siteDetails.clientId',
                foreignField: '_id',
                as: 'clientDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$clientDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        if (clientId) {
            pipeline.push({
                $match: { 'siteDetails.clientId': new mongoose.Types.ObjectId(clientId) }
            });
        }

        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'userId',
                foreignField: '_id',
                as: 'officerDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$officerDetails',
                preserveNullAndEmptyArrays: true
            }
        });
        pipeline.push({
            $project: {
                _id: 1,
                inDate: 1,
                outDate: 1,
                inDateLocal: 1,
                outDateLocal: 1,
                day: 1,
                deviceType: 1,
                minutesBetween: 1,
                hoursBetween: 1,
                clockInType: 1,
                clockOutType: 1,
                comment: 1,
                latitude: 1,
                longitude: 1,
                outLatitude: 1,
                outLongitude: 1,
                distance: 1,
                distanceOutTime: 1,
                locationRatingIn: 1,
                locationRatingOut: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'officerDetails.userName': 1,
                'officerDetails.employeeNumber': 1,
                addBy: 1,
                is_updated: 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const clockInOutData = await ClockInOut.aggregate(pipeline);

        const dataCounts = clockInOutData.length;

        res.status(200).json({ clockInOutData, dataCounts });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.clockAdd = async (req, res) => {
    const { userId, clientSiteId, inDateLocal, outDateLocal, clockInType, clockOutType, day, comment } = req.body;
    try {
        const siteData = await Site.findById(clientSiteId);
        if (!siteData) {
            return res.status(404).json({
                success: false,
                message: "Site not found.",
                data: null
            });
        }

        if (inDateLocal && !clockInType) {
            return res.status(400).json({
                success: false,
                message: "Clock-in type is required to start a shift. Please choose one.",
                data: null
            });
        }

        if (outDateLocal && !clockOutType) {
            return res.status(400).json({
                success: false,
                message: "Clock-out type is required to end a shift. Please choose one.",
                data: null
            });
        }

        const inDate = moment.tz(inDateLocal, SITE_TZ);

        let outDate = null;
        let minutesBetween = 0;
        let hoursBetween = "";

        if (outDateLocal) {
            outDate = moment.tz(outDateLocal, SITE_TZ);

            if (outDate <= inDate) {
                return res.status(400).json({
                    success: false,
                    message: "Out date and time must be after in date and time.",
                    data: null
                });
            }

            const differenceInMilliseconds = outDate - inDate;
            minutesBetween = Math.floor(differenceInMilliseconds / (1000 * 60));
            hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);
        }

        if (!outDateLocal) {
            const activeSession = await ActiveSession.findOne({
                userId,
                isActive: true
            });

            if (activeSession) {
                if (activeSession.clientSiteId.toString() === clientSiteId) {
                    return res.status(400).json({
                        success: false,
                        message: "Officer already has an ongoing shift at this site.",
                        data: null
                    });
                } else {
                    return res.status(400).json({
                        success: false,
                        message: "Officer already has an ongoing shift at a different site. Complete it before starting a new shift.",
                        data: null
                    });
                }
            }
        }

        const newClockIn = new ClockInOut({
            userId,
            clientSiteId,
            inDateLocal,
            outDateLocal: outDateLocal || null,
            clockInType,
            clockOutType: outDateLocal ? clockOutType : null,
            isComplete: !!outDateLocal,
            minutesBetween,
            hoursBetween,
            day,
            comment,
            addBy: "admin"
        });

        await newClockIn.save();

        if (outDateLocal) {
            await TimeSheet.create({
                userId,
                clientSiteId,
                startDateTime: inDateLocal,
                endDateTime: outDateLocal,
                clockInOutId: newClockIn._id,
                totalHours: hoursBetween
            });
        }

        if (!outDateLocal) {
            const existingSession = await ActiveSession.findOne({
                userId,
                isActive: true
            });

            if (existingSession) {
                await ActiveSession.updateOne(
                    { _id: existingSession._id },
                    { isActive: false }
                );
            }

            const sessionToken = generateSessionToken();

            const newSession = new ActiveSession({
                userId,
                clockInOutId: newClockIn._id,
                clientSiteId,
                sessionToken,
                isActive: true,
                lastClockType: "start-shift",
                lastActivity: new Date()
            });

            await newSession.save();

            newClockIn.sessionToken = sessionToken;
        }

        res.status(201).json({ success: true, message: "Submitted Successfully.", data: newClockIn });
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "Internal Server Error.", error, data: null });
    }
};

module.exports.updateClock = async (req, res) => {
    const { _id } = req.params;
    const { inDateLocal, outDateLocal, clockInType, clockOutType, day, comment } = req.body;

    try {
        const clockInRecord = await ClockInOut.findById(_id);
        if (!clockInRecord) {
            return res.status(404).json({
                success: false,
                message: "Clock-in record not found.",
                data: null
            });
        }

        const inDate = moment.tz(
            inDateLocal || clockInRecord.inDateLocal,
            SITE_TZ
        );

        const outDate = outDateLocal
            ? moment.tz(outDateLocal, SITE_TZ)
            : clockInRecord.outDateLocal
                ? moment.tz(clockInRecord.outDateLocal, SITE_TZ)
                : null;

        if (outDate && outDate <= inDate) {
            return res.status(400).json({
                success: false,
                message: "Out date and time must be after the in date and time.",
                data: null
            });
        }

        let minutesBetween = clockInRecord.minutesBetween;
        let hoursBetween = clockInRecord.hoursBetween;

        if (outDate) {
            const diff = outDate - inDate;
            minutesBetween = Math.floor(diff / (1000 * 60));
            hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);
        }

        const originalOutDateLocal = clockInRecord.outDateLocal;

        clockInRecord.inDateLocal = inDateLocal || clockInRecord.inDateLocal;
        clockInRecord.outDateLocal = outDateLocal || clockInRecord.outDateLocal;
        clockInRecord.clockInType = clockInType || clockInRecord.clockInType;

        if (clockOutType !== undefined) {
            clockInRecord.clockOutType = clockOutType;
            if (clockOutType == 1) {
                clockInRecord.isComplete = true;
            }
        }

        clockInRecord.day = day || clockInRecord.day;
        clockInRecord.minutesBetween = minutesBetween;
        clockInRecord.hoursBetween = hoursBetween;
        clockInRecord.comment = comment || clockInRecord.comment;
        clockInRecord.isComplete = true;
        clockInRecord.is_updated = true;

        await clockInRecord.save();

        const shouldUpdateTimeSheet = outDateLocal || clockOutType == 1;

        if (shouldUpdateTimeSheet) {
            const existingTimeSheet = await TimeSheet.findOne({
                startDateTime: originalOutDateLocal ? clockInRecord.inDateLocal : null,
                endDateTime: originalOutDateLocal || null,
                userId: clockInRecord.userId
            });

            if (existingTimeSheet) {
                existingTimeSheet.startDateTime = clockInRecord.inDateLocal;
                existingTimeSheet.endDateTime = clockInRecord.outDateLocal;
                existingTimeSheet.totalHours = clockInRecord.hoursBetween;
                await existingTimeSheet.save();
            } else {
                const alternativeTimeSheet = await TimeSheet.findOne({
                    clockInOutId: clockInRecord._id
                });

                if (alternativeTimeSheet) {
                    alternativeTimeSheet.startDateTime = clockInRecord.inDateLocal;
                    alternativeTimeSheet.endDateTime = clockInRecord.outDateLocal;
                    alternativeTimeSheet.totalHours = clockInRecord.hoursBetween;
                    await alternativeTimeSheet.save();
                } else {
                    await TimeSheet.create({
                        userId: clockInRecord.userId,
                        clientSiteId: clockInRecord.clientSiteId,
                        clockInOutId: clockInRecord._id,
                        startDateTime: clockInRecord.inDateLocal,
                        endDateTime: clockInRecord.outDateLocal,
                        totalHours: clockInRecord.hoursBetween
                    });
                }
            }
        }

        const shouldEndShift = shouldUpdateTimeSheet || clockInRecord.isComplete;

        if (shouldEndShift) {
            const activeSession = await ActiveSession.findOne({
                userId: clockInRecord.userId,
                isActive: true
            });

            if (activeSession) {
                await ActiveSession.updateOne(
                    { _id: activeSession._id },
                    { isActive: false }
                );

                if (socket) {
                    try {
                        socket.getInstance().activeOfficers.delete(clockInRecord.userId);
                        socket.getInstance().sendActiveOfficersToAdmin();
                    } catch (e) {
                        console.log("Socket cleanup error:", e);
                    }
                }
            }
        }

        res.status(200).json({
            success: true,
            message: "Clock record updated successfully.",
            data: clockInRecord
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null
        });
    }
};

module.exports.clockRecordDelete = async (req, res) => {
    try {
        const { _id } = req.params;
        const deletedData = await ClockInOut.findByIdAndDelete(_id);

        if (!deletedData) {
            return res.status(404).json({
                success: false,
                message: "Clock-in record not found.",
                data: null
            });
        }

        await TimeSheet.deleteOne({ clockInOutId: _id });

        res.status(200).json({
            success: true,
            message: "Clock-in record deleted successfully.",
            data: deletedData
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null
        });
    }
}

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
            matchFilter.userId = { $in: userIds.map(id => new mongoose.Types.ObjectId(id)) };
        };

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
        return res.status(200).json({ success: true, msg: "data retrived successfully.", data: result });
    } catch (error) {
        return res.status(500).json({ success: false, msg: "Internal server error." });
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
            return res.status(200).json({ success: false, msg: "data found for this user." });
        }

        return res.status(200).json({
            success: true,
            msg: "data retrieved successfully.",
            data: result,
        });
    } catch (error) {
        console.log(error)
        return res.status(500).json({ success: false, msg: "Internal server error." });
    }
};

function haversineDistance(lat1, lon1, lat2, lon2) {
    const toRad = angle => (angle * Math.PI) / 180;
    const R = 6371 * 1000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

module.exports.checkOfficerLocation = async (req, res) => {
    try {
        const { userId, siteId, latitude, longitude } = req.body;

        const activeShift = await ClockInOut.findOne({
            userId,
            clientSiteId: siteId,
            isComplete: false
        });

        if (!activeShift)
            return res.status(400).json({ success: false, message: "No active shift found." });

        if (activeShift.clockInType === 2 || activeShift.clockInType === 3) {
            return res.status(200).json({
                success: true,
                message: "Officer on lunch/break."
            });
        }

        const site = await Site.findById(siteId);

        const siteLat = site.geofenceCenter.latitude;
        const siteLon = site.geofenceCenter.longitude;
        const radius = site.geofenceRadius;

        const distance = haversineDistance(latitude, longitude, siteLat, siteLon);
        const date = new Date().toISOString();

        if (distance > radius) {
            const alert = await ShiftAlert.create({
                clockId: activeShift._id,
                officerId: userId,
                siteId,
                date,
                distanceFromSite: distance.toFixed(2),
                location: { latitude, longitude },
                message: `Officer not at site (Distance: ${distance.toFixed(2)}m, Allowed: ${radius}m)`
            });

            const officer = await Officer.findById(userId);
            const officerName = officer ? officer.firstName + (officer.lastName ? ` ${officer.lastName}` : '') : 'N/A';

            await sendOfficerLeftSiteEmail({
                officerName,
                siteName: site.siteName || "N/A",
                distance,
                allowedRadius: radius,
                timestamp: date,
            });

            return res.status(200).json({
                success: true,
                message: "Alert triggered: Officer not at site location.",
                alert
            });
        }

        return res.status(200).json({
            success: true,
            message: "Officer within site radius."
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.getOfficerLocationAlerts = async (req, res) => {
    try {
        const alerts = await ShiftAlert.find()
            .populate('officerId', 'firstName lastName')
            .populate('siteId', 'siteName')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            message: "Officers location alerts retrieved successfully.",
            data: alerts
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.getOfficersOnSite = async (req, res) => {
    try {
        const activeShifts = await ClockInOut.find({ isComplete: false })
            .populate('userId', 'firstName lastName')
            .populate('clientSiteId', 'siteName');

        res.status(200).json({
            success: true,
            message: "Officers on site retrieved successfully.",
            data: activeShifts
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};