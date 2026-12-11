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

const formatDuration = (minutes) => {
    const wholeHours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return {
        minutes,
        hours: `${wholeHours} ${wholeHours === 1 ? "hour" : "hours"} ` +
            `${remainingMinutes} ${remainingMinutes === 1 ? "minute" : "minutes"}`,
        decimalHours: Number((minutes / 60).toFixed(2)),
    };
};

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

const SHIFT_WINDOWS = {
    day: { start: "06:00", end: "14:00" },
    swing: { start: "14:00", end: "22:00" },
    graveyard: { start: "22:00", end: "06:00" },
};

const toMinutes = (hhmm) => {
    if (!hhmm || typeof hhmm !== "string") return null;
    const parts = hhmm.split(":");
    if (parts.length < 2) return null;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
};

exports.getAllAvailabilitySchedules = async (req, res) => {
    try {
        const {
            search = "",
            city = "",
            day = "",
            shift = "",
            startTime = "",
            endTime = "",
            page,
            limit,
        } = req.query;

        const query = {};

        if (typeof search === "string" && search.trim()) {
            const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(escaped, "i");
            query.$or = [{ officerName: regex }, { email: regex }];
        }

        if (typeof city === "string" && city.trim()) {
            const escapedCity = city.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            query.city = new RegExp(escapedCity, "i");
        }

        if (typeof day === "string" && day.trim()) {
            query.days = day.trim();
        }

        let schedules = await Availability.find(query)
            .sort({ createdAt: -1 })
            .lean();

        let effectiveStart = typeof startTime === "string" ? startTime.trim() : "";
        let effectiveEnd = typeof endTime === "string" ? endTime.trim() : "";
        const normalizedShift = typeof shift === "string" ? shift.trim().toLowerCase() : "";

        if (normalizedShift && SHIFT_WINDOWS[normalizedShift]) {
            effectiveStart = SHIFT_WINDOWS[normalizedShift].start;
            effectiveEnd = SHIFT_WINDOWS[normalizedShift].end;
        }

        if (normalizedShift || effectiveStart || effectiveEnd) {
            const reqStartMin = toMinutes(effectiveStart);
            const reqEndMin = toMinutes(effectiveEnd);

            schedules = schedules.filter((record) => {
                const daysToCheck = day.trim() ? [day.trim()] : (record.days || []);
                return daysToCheck.some((d) => {
                    const avail = record.schedules?.[d];
                    if (!avail) return false;

                    if (normalizedShift === "graveyard") {
                        return (avail.start >= "22:00") || (avail.end <= "06:00");
                    }

                    const availStartMin = toMinutes(avail.start);
                    const availEndMin = toMinutes(avail.end);
                    if (availStartMin === null || availEndMin === null) return false;

                    const startMatch = reqStartMin === null || availStartMin <= reqStartMin;
                    const endMatch = reqEndMin === null || availEndMin >= reqEndMin;
                    return startMatch && endMatch;
                });
            });
        }

        const total = schedules.length;

        if (page !== undefined || limit !== undefined) {
            const pageNum = Math.max(1, parseInt(page, 10) || 1);
            const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
            const totalPages = Math.max(1, Math.ceil(total / limitNum));
            const safePage = Math.min(pageNum, totalPages);
            const startIndex = (safePage - 1) * limitNum;
            const paginated = schedules.slice(startIndex, startIndex + limitNum);

            return res.status(200).json({
                message: 'Availability schedules fetched successfully',
                schedules: paginated,
                pagination: {
                    total,
                    page: safePage,
                    limit: limitNum,
                    totalPages,
                },
            });
        }

        res.status(200).json({
            message: 'Availability schedules fetched successfully',
            schedules,
            pagination: {
                total,
                page: 1,
                limit: total || 20,
                totalPages: 1,
            },
        });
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
        const { officerId, startDate, endDate } = req.query;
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
        const hasCustomRange = Boolean(startDate && moment(startDate, "YYYY-MM-DD", true).isValid());

        let weekStart;
        let weekEnd;
        if (hasCustomRange) {
            const parsedStart = moment.tz(startDate, "YYYY-MM-DD", SITE_TZ).startOf("day");
            const parsedEnd =
                endDate && moment(endDate, "YYYY-MM-DD", true).isValid()
                    ? moment.tz(endDate, "YYYY-MM-DD", SITE_TZ).startOf("day")
                    : parsedStart.clone().add(6, "days");
            const safeEndDay = parsedEnd.isBefore(parsedStart) ? parsedStart.clone() : parsedEnd;
            const maxEndDay = parsedStart.clone().add(60, "days");
            const finalEndDay = safeEndDay.isAfter(maxEndDay) ? maxEndDay : safeEndDay;

            weekStart = parsedStart.clone().startOf("isoWeek");
            weekEnd = finalEndDay.clone().endOf("isoWeek").add(1, "millisecond");
        } else {
            weekStart = now.clone().startOf("isoWeek");
            weekEnd = weekStart.clone().add(1, "week");
        }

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

        // Initialize ISO week buckets covering [weekStart, weekEnd)
        const weekBuckets = [];
        let wCursor = weekStart.clone().startOf("isoWeek");
        while (wCursor.isBefore(weekEnd)) {
            const wEnd = wCursor.clone().add(1, "week");
            weekBuckets.push({
                startMoment: wCursor.clone(),
                endMoment: wEnd,
                attendedMinutes: 0,
                attendedShifts: [],
                scheduledMinutes: 0,
                upcomingShifts: [],
            });
            wCursor = wEnd;
        }

        const findBucket = (m) =>
            weekBuckets.find((b) => !m.isBefore(b.startMoment) && m.isBefore(b.endMoment));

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

            const shiftObj = {
                startDateTime: timesheet.startDateTime,
                endDateTime: timesheet.endDateTime,
                site: timesheet.clientSiteId
                    ? {
                        id: timesheet.clientSiteId._id,
                        name: timesheet.clientSiteId.siteName,
                    }
                    : null,
                ...formatDuration(minutes),
            };

            attendedMinutes += minutes;
            attendedShifts.push(shiftObj);

            const bucket = findBucket(start.clone().tz(SITE_TZ));
            if (bucket) {
                bucket.attendedMinutes += minutes;
                bucket.attendedShifts.push(shiftObj);
            }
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

                    const shiftObj = {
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
                    };

                    attendedMinutes += minutes;
                    attendedShifts.push(shiftObj);

                    const bucket = findBucket(start);
                    if (bucket) {
                        bucket.attendedMinutes += minutes;
                        bucket.attendedShifts.push(shiftObj);
                    }
                    continue;
                }

                if (start.isAfter(now)) {
                    const overlapStart = Math.max(start.valueOf(), weekStart.valueOf());
                    const overlapEnd = Math.min(end.valueOf(), weekEnd.valueOf());
                    if (overlapEnd <= overlapStart) {
                        continue;
                    }

                    const minutes = Math.floor((overlapEnd - overlapStart) / 60000);
                    const shiftObj = {
                        startDateTime: start.clone().tz(SITE_TZ).format(),
                        endDateTime: end.clone().tz(SITE_TZ).format(),
                        site,
                        ...formatDuration(minutes),
                    };

                    scheduledMinutes += minutes;
                    upcomingShifts.push(shiftObj);

                    const bucket = findBucket(start);
                    if (bucket) {
                        bucket.scheduledMinutes += minutes;
                        bucket.upcomingShifts.push(shiftObj);
                    }
                }
            }
        }

        upcomingShifts.sort(
            (a, b) => new Date(a.startDateTime) - new Date(b.startDateTime)
        );
        attendedShifts.sort(
            (a, b) => new Date(a.startDateTime) - new Date(b.startDateTime)
        );

        const weeklyBreakdown = weekBuckets.map((b) => {
            b.upcomingShifts.sort((x, y) => new Date(x.startDateTime) - new Date(y.startDateTime));
            b.attendedShifts.sort((x, y) => new Date(x.startDateTime) - new Date(y.startDateTime));
            const totalMin = b.attendedMinutes + b.scheduledMinutes;
            const totalDur = formatDuration(totalMin);
            const displayEnd = b.endMoment.clone().subtract(1, "millisecond");
            return {
                start: b.startMoment.format(),
                end: displayEnd.format(),
                label: `${b.startMoment.format("MMM D")} – ${displayEnd.format("MMM D, YYYY")}`,
                attended: {
                    ...formatDuration(b.attendedMinutes),
                    shifts: b.attendedShifts,
                },
                scheduled: {
                    ...formatDuration(b.scheduledMinutes),
                    shifts: b.upcomingShifts,
                },
                combinedHours: totalDur.hours,
                combinedMinutes: totalDur.minutes,
                combinedDecimalHours: totalDur.decimalHours,
                isOvertime: totalMin >= 40 * 60,
            };
        });

        const combinedDuration = formatDuration(attendedMinutes + scheduledMinutes);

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
                weeklyBreakdown,
                combinedHours: combinedDuration.hours,
                combinedMinutes: combinedDuration.minutes,
                combinedDecimalHours: combinedDuration.decimalHours,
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
