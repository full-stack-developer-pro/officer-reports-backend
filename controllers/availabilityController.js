const Availability = require('../models/availabilityScheduleModel');
const mongoose = require("mongoose");
const moment = require("moment-timezone");
const Officer = require("../models/officersModel");
const Schedule = require("../models/scheduleModel");
const TimeSheet = require("../models/timesheetModel");

const SITE_TZ = "America/Los_Angeles";

const parseScheduleDateTime = (dateTime) =>
    moment.tz(
        moment.utc(dateTime).format("YYYY-MM-DDTHH:mm:ss.SSS"),
        SITE_TZ
    );

const getTimesheetMinutes = (timesheet, elapsedMinutes) => {
    if (typeof timesheet.totalMinutes === "number" && timesheet.totalMinutes >= 0) {
        return timesheet.totalMinutes;
    }

    const hoursText = String(timesheet.totalHours || "");
    const hoursMatch = hoursText.match(/(\d+(?:\.\d+)?)\s*hrs?\b/i);
    const minutesMatch = hoursText.match(/(\d+(?:\.\d+)?)\s*mins?\b/i);
    if (hoursMatch || minutesMatch) {
        return Math.round(Number(hoursMatch?.[1] || 0) * 60) +
            Math.round(Number(minutesMatch?.[1] || 0));
    }

    return elapsedMinutes;
};

const formatDuration = (minutes) => ({
    minutes,
    hours: Number((minutes / 60).toFixed(2)),
});

exports.createAvailabilitySchedule = async (req, res) => {
    try {
        const { officeId, type, officerName, email, phone, city, days, schedules } = req.body;

        if (officeId) {
            const existingSchedule = await Availability.findOne({
                officeId: officeId,
            });

            if (existingSchedule) {
                return res.status(400).json({
                    message: "Availability schedule already exists for this officer",
                });
            }
        }

        const newSchedule = new Availability({
            officeId,
            type,
            officerName,
            email,
            phone,
            city,
            days,
            schedules
        });

        const savedSchedule = await newSchedule.save();
        res.status(201).json({ message: 'Availability schedule created successfully', schedule: savedSchedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getAllAvailabilitySchedules = async (req, res) => {
    try {
        const schedules = await Availability.find();
        res.status(200).json({ message: 'Availability schedules fetched successfully', schedules });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        const schedule = await Availability.findById(id);
        if (!schedule) {
            return res.status(404).json({ message: 'Availability schedule not found' });
        }
        res.status(200).json({ message: 'Availability schedule fetched successfully', schedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.updateAvailabilitySchedule = async (req, res) => {
    try {
        const { id } = req.params;
        const { officeId, type, officerName, email, phone, city, days, schedules } = req.body;

        const existingSchedule = await Availability.findOne({
            officeId: officeId,
            _id: { $ne: id }
        });

        if (existingSchedule) {
            return res.status(400).json({
                message: "Another availability schedule already exists for this officer",
            });
        }

        const updatedSchedule = await Availability.findByIdAndUpdate(id, {
            officeId,
            type,
            officerName,
            email,
            phone,
            city,
            days,
            schedules
        }, { new: true });

        if (!updatedSchedule) {
            return res.status(404).json({ message: 'Availability schedule not found' });
        }

        res.status(200).json({ message: 'Availability schedule updated successfully', schedule: updatedSchedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.deleteAvailabilitySchedule = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedSchedule = await Availability.findByIdAndDelete(id);
        if (!deletedSchedule) {
            return res.status(404).json({ message: 'Availability schedule not found' });
        }
        res.status(200).json({ message: 'Availability schedule deleted successfully', schedule: deletedSchedule });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getAvailabilityByOfficeId = async (req, res) => {
    try {
        const { officeId } = req.params;
        const schedules = await Availability.find({ officeId });
        res.status(200).json({ message: 'Availability schedules fetched successfully', schedules });
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
};

exports.getOfficerCurrentWeekAvailability = async (req, res) => {
    try {
        const { officerId } = req.query;
        if (!mongoose.isValidObjectId(officerId)) {
            return res.status(400).json({
                success: false,
                message: "A valid officerId query parameter is required.",
                data: null,
            });
        }

        const officer = await Officer.findById(officerId)
            .select("firstName lastName emailAddress");
        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "Officer not found.",
                data: null,
            });
        }

        const now = moment().tz(SITE_TZ);
        const weekStart = now.clone().startOf("isoWeek");
        const weekEnd = weekStart.clone().add(1, "week");
        const weekStartDate = weekStart.toDate();
        const weekEndDate = weekEnd.toDate();
        const scheduleWeekStartDate = moment
            .utc(weekStart.format("YYYY-MM-DDTHH:mm:ss.SSS"))
            .toDate();
        const scheduleWeekEndDate = moment
            .utc(weekEnd.format("YYYY-MM-DDTHH:mm:ss.SSS"))
            .toDate();

        const [timesheets, schedules] = await Promise.all([
            TimeSheet.find({
                userId: officer._id,
                $expr: {
                    $and: [
                        {
                            $lt: [
                                {
                                    $convert: {
                                        input: "$startDateTime",
                                        to: "date",
                                        onError: null,
                                        onNull: null,
                                    },
                                },
                                weekEndDate,
                            ],
                        },
                        {
                            $gt: [
                                {
                                    $convert: {
                                        input: "$endDateTime",
                                        to: "date",
                                        onError: null,
                                        onNull: null,
                                    },
                                },
                                weekStartDate,
                            ],
                        },
                    ],
                },
            })
                .select("clientSiteId startDateTime endDateTime totalHours totalMinutes")
                .populate("clientSiteId", "siteName"),
            Schedule.find({
                officerId: officer._id,
                status: { $ne: false },
                "dates.startDateTime": { $lt: scheduleWeekEndDate },
                "dates.endDateTime": { $gt: scheduleWeekStartDate },
            })
                .select("siteId dates")
                .populate("siteId", "siteName"),
        ]);

        let attendedMinutes = 0;
        const attendedShifts = [];
        for (const timesheet of timesheets) {
            if (!timesheet.startDateTime || !timesheet.endDateTime) {
                continue;
            }

            const start = moment.parseZone(timesheet.startDateTime);
            const end = moment.parseZone(timesheet.endDateTime);
            if (!start.isValid() || !end.isValid() || !end.isAfter(start)) {
                continue;
            }

            const overlapStart = Math.max(start.valueOf(), weekStart.valueOf());
            const overlapEnd = Math.min(end.valueOf(), weekEnd.valueOf());
            if (overlapEnd <= overlapStart) {
                continue;
            }

            const elapsedMinutes = Math.floor((end.valueOf() - start.valueOf()) / 60000);
            const fullShiftMinutes = getTimesheetMinutes(timesheet, elapsedMinutes);
            const overlapMinutes = Math.floor((overlapEnd - overlapStart) / 60000);
            const minutes = overlapMinutes === elapsedMinutes
                ? fullShiftMinutes
                : Math.round(fullShiftMinutes * overlapMinutes / elapsedMinutes);

            attendedMinutes += minutes;
            attendedShifts.push({
                startDateTime: timesheet.startDateTime,
                endDateTime: timesheet.endDateTime,
                site: timesheet.clientSiteId
                    ? {
                        id: timesheet.clientSiteId._id,
                        name: timesheet.clientSiteId.siteName,
                    }
                    : null,
                ...formatDuration(minutes),
            });
        }

        let scheduledMinutes = 0;
        const upcomingShifts = [];
        for (const schedule of schedules) {
            for (const shift of schedule.dates || []) {
                if (!shift.startDateTime || !shift.endDateTime) {
                    continue;
                }

                const start = parseScheduleDateTime(shift.startDateTime);
                const end = parseScheduleDateTime(shift.endDateTime);
                if (
                    !start.isValid() ||
                    !end.isValid() ||
                    !end.isAfter(start) ||
                    !start.isBefore(weekEnd) ||
                    !end.isAfter(weekStart)
                ) {
                    continue;
                }

                const site = schedule.siteId
                    ? {
                        id: schedule.siteId._id,
                        name: schedule.siteId.siteName,
                    }
                    : null;

                if (start.isSameOrBefore(now) && end.isAfter(now)) {
                    const overlapStart = Math.max(start.valueOf(), weekStart.valueOf());
                    const overlapEnd = Math.min(end.valueOf(), weekEnd.valueOf());
                    const minutes = Math.max(
                        0,
                        Math.floor((overlapEnd - overlapStart) / 60000)
                    );

                    attendedMinutes += minutes;
                    attendedShifts.push({
                        startDateTime: moment
                            .max(start, weekStart)
                            .tz(SITE_TZ)
                            .format(),
                        endDateTime: end
                            .clone()
                            .tz(SITE_TZ)
                            .format(),
                        status: "in-progress",
                        source: "schedule",
                        site,
                        ...formatDuration(minutes),
                    });
                    continue;
                }

                if (start.isAfter(now)) {
                    const overlapStart = Math.max(start.valueOf(), weekStart.valueOf());
                    const overlapEnd = Math.min(end.valueOf(), weekEnd.valueOf());
                    if (overlapEnd <= overlapStart) {
                        continue;
                    }

                    const minutes = Math.floor((overlapEnd - overlapStart) / 60000);
                    scheduledMinutes += minutes;
                    upcomingShifts.push({
                        startDateTime: start.clone().tz(SITE_TZ).format(),
                        endDateTime: end.clone().tz(SITE_TZ).format(),
                        site,
                        ...formatDuration(minutes),
                    });
                }
            }
        }

        upcomingShifts.sort(
            (a, b) => new Date(a.startDateTime) - new Date(b.startDateTime)
        );
        attendedShifts.sort(
            (a, b) => new Date(a.startDateTime) - new Date(b.startDateTime)
        );

        return res.status(200).json({
            success: true,
            message: "Officer current-week hours fetched successfully.",
            data: {
                officer: {
                    id: officer._id,
                    firstName: officer.firstName,
                    lastName: officer.lastName,
                    emailAddress: officer.emailAddress,
                },
                week: {
                    timezone: SITE_TZ,
                    start: weekStart.format(),
                    end: weekEnd.clone().subtract(1, "millisecond").format(),
                },
                attended: {
                    ...formatDuration(attendedMinutes),
                    shifts: attendedShifts,
                },
                scheduled: {
                    ...formatDuration(scheduledMinutes),
                    shifts: upcomingShifts,
                },
                combinedHours: Number(
                    ((attendedMinutes + scheduledMinutes) / 60).toFixed(2)
                ),
            },
        });
    } catch (error) {
        console.error("Error fetching officer current-week availability:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            data: null,
        });
    }
};
