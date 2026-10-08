const moment = require('moment-timezone');
const Schedule = require('../models/scheduleModel');
const Officer = require('../models/officersModel');
const Vacation = require('../models/vacationRequestModel');
const Site = require('../models/sitesModel');
const response = require("../services/response");
const { sendEmail } = require('../services/emailService');
const { sendScheduleUpdateEmail } = require('../services/emailService');
const mongoose = require("mongoose");
const ActiveSession = require('../models/activeStatusModel');
const ClockInOut = require('../models/clockInOutModel');

module.exports.createSchedule = async (req, res) => {
    try {
        const { postItem, instruction, clientId, siteId, officerId, absentOfficerId, vacationId, callOff, from, to, times } = req.body;

        const fromMoment = moment.utc(from).startOf("day");
        const toMoment = moment.utc(to).endOf("day");

        const fromDate = fromMoment.toDate();
        const toDate = toMoment.toDate();

        if (!Array.isArray(times) || times.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide times array with day, startTime, and endTime.",
                data: null
            });
        }

        const newDateEntries = [];
        let curr = fromMoment.clone();

        while (curr.isSameOrBefore(toMoment, "day")) {
            const dayName = curr.format("dddd");
            const match = times.find(t => t.day.toLowerCase() === dayName.toLowerCase());

            if (match) {
                const [sh, sm] = match.startTime.split(":").map(Number);
                const [eh, em] = match.endTime.split(":").map(Number);

                const startDateTime = curr.clone().hours(sh).minutes(sm).seconds(0).millisecond(0).toDate();

                let endMoment = curr.clone().hours(eh).minutes(em).seconds(0).millisecond(0);

                if (eh < sh || (eh === sh && em <= sm)) {
                    endMoment = endMoment.add(1, "day");
                }

                newDateEntries.push({
                    date: curr.clone().startOf("day").toDate(),
                    day: dayName,
                    startDateTime: startDateTime,
                    endDateTime: endMoment.toDate()
                });
            }

            curr.add(1, "day");
        }

        if (newDateEntries.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No matching days found between the provided date range and time slots.",
                data: null
            });
        }

        const overlapQuery = {
            officerId,
            dates: {
                $elemMatch: {
                    $or: newDateEntries.map(nd => ({
                        date: nd.date,
                        startDateTime: { $lt: nd.endDateTime },
                        endDateTime: { $gt: nd.startDateTime }
                    }))
                }
            }
        };

        const overlappingSchedule = await Schedule.findOne(overlapQuery);

        if (overlappingSchedule) {

            const conflicts = [];

            for (const newSlot of newDateEntries) {
                for (const existingSlot of overlappingSchedule.dates) {

                    const isOverlap =
                        existingSlot.startDateTime < newSlot.endDateTime &&
                        existingSlot.endDateTime > newSlot.startDateTime;

                    if (isOverlap) {

                        const start = moment(existingSlot.startDateTime)
                            .local()
                            .format("DD MMM YYYY, hh:mm A");

                        const end = moment(existingSlot.endDateTime)
                            .local()
                            .format("DD MMM YYYY, hh:mm A");

                        conflicts.push(`${start} → ${end}`);
                    }
                }
            }

            return res.status(400).json({
                success: false,
                message: `Officer already scheduled during: ${[...new Set(conflicts)].join(" | ")}`,
                data: null
            });
        }

        const schedule = new Schedule({
            postItem,
            instruction,
            clientId,
            siteId,
            officerId,
            vacationId,
            absentOfficerId,
            callOff,
            from: fromDate,
            to: toDate,
            dates: newDateEntries
        });

        await schedule.save();

        if (callOff && vacationId) {
            const vacation = await Vacation.findById(vacationId);

            if (vacation) {
                vacation.relievingOfficerId = officerId;
                await vacation.save();
            }
        }

        await Officer.findByIdAndUpdate(
            officerId,
            { $addToSet: { assignSiteIds: siteId } },
            { new: true }
        );

        res.status(201).json({
            success: true,
            message: "Schedule created successfully",
            data: schedule
        });

        try {
            const officer = await Officer.findById(officerId).populate("clientId");
            const site = await Site.findById(siteId);

            const officerEmail = officer?.emailAddress?.trim();
            const clientEmail = officer?.clientId?.emailAddress?.trim();

            const siteName = site?.siteName || "N/A";
            const officerName = `${officer?.firstName || ""} ${officer?.lastName || ""}`.trim();

            const formattedFrom = moment(schedule.from).format('DD/MM/YYYY');
            const formattedTo = moment(schedule.to).format('DD/MM/YYYY');

            const scheduleBreakdown = schedule.dates.map(d => `
                <li>${moment(d.startDateTime).format('DD/MM/YYYY HH:mm')} to ${moment(d.endDateTime).format('DD/MM/YYYY HH:mm')} (${d.day})</li>
            `).join('');

            const emailTasks = [];

            if (officerEmail) {
                const officerEmailContent = `
                    <h3>Hello ${officer?.firstName || "Officer"}</h3>
                    <p>You have been assigned a new schedule at <strong>${siteName}</strong>.</p>
                    <ul>
                        <li><strong>Start Date:</strong> ${formattedFrom}</li>
                        <li><strong>End Date:</strong> ${formattedTo}</li>
                    </ul>
                    <p><strong>Schedule Breakdown:</strong></p>
                    <ul>${scheduleBreakdown}</ul>
                `;

                emailTasks.push(
                    sendEmail(officerEmail, 'New Schedule Assigned', officerEmailContent)
                );
            }

            if (clientEmail) {
                const clientEmailContent = `
                    <h3>New Officer Schedule Assigned</h3>
                    <p>An officer has been scheduled for the following details:</p>
                    <ul>
                        <li><strong>Officer Name:</strong> ${officerName || "N/A"}</li>
                        <li><strong>Site Name:</strong> ${siteName}</li>
                        <li><strong>Start Date:</strong> ${formattedFrom}</li>
                        <li><strong>End Date:</strong> ${formattedTo}</li>
                    </ul>
                    <p><strong>Schedule Breakdown:</strong></p>
                    <ul>${scheduleBreakdown}</ul>
                `;

                emailTasks.push(
                    sendEmail(clientEmail, 'New Officer Schedule', clientEmailContent)
                );
            }

            if (emailTasks.length > 0) {
                await Promise.all(emailTasks);
            }

        } catch (emailErr) {
            console.error("Error sending emails:", emailErr);
        }
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null
        });
    }
};

// module.exports.updateSchedule = async (req, res) => {
//     try {
//         const { scheduleId } = req.params;
//         const {
//             slotUpdates,
//             postItem,
//             instruction,
//             siteId,
//             officerId,
//             from,
//             to,
//             times,
//             status
//         } = req.body;

//         const schedule = await Schedule.findById(scheduleId);
//         if (!schedule) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Schedule not found",
//                 data: null
//             });
//         }

//         if (Array.isArray(slotUpdates) && slotUpdates.length > 0) {

//             const otherSchedules = await Schedule.find({
//                 _id: { $ne: scheduleId },
//                 officerId: schedule.officerId
//             });

//             for (const slot of slotUpdates) {
//                 const { slotId, date, day, startDateTime, endDateTime } = slot;

//                 const slotIndex = schedule.dates.findIndex(
//                     d => d._id.toString() === slotId
//                 );
//                 if (slotIndex === -1) continue;

//                 const newStart = new Date(startDateTime);
//                 const newEnd = new Date(endDateTime);

//                 if (newEnd <= new Date()) {
//                     continue;
//                 }

//                 for (const otherSchedule of otherSchedules) {
//                     for (const existingSlot of otherSchedule.dates) {

//                         if (existingSlot.endDateTime <= new Date()) {
//                             continue;
//                         }

//                         if (
//                             existingSlot.startDateTime < newEnd &&
//                             existingSlot.endDateTime > newStart
//                         ) {
//                             return res.status(400).json({
//                                 success: false,
//                                 message: `Conflict with existing schedule: ${moment(existingSlot.startDateTime).format("DD MMM YYYY, hh:mm A")} → ${moment(existingSlot.endDateTime).format("DD MMM YYYY, hh:mm A")}`,
//                                 data: null
//                             });
//                         }
//                     }
//                 }

//                 schedule.dates[slotIndex] = {
//                     ...schedule.dates[slotIndex]._doc,
//                     date: date ? new Date(date) : schedule.dates[slotIndex].date,
//                     day: day || schedule.dates[slotIndex].day,
//                     startDateTime: newStart,
//                     endDateTime: newEnd
//                 };

//                 // const newStart = new Date(startDateTime);
//                 // const newEnd = new Date(endDateTime);

//                 // for (const otherSchedule of otherSchedules) {
//                 //     for (const existingSlot of otherSchedule.dates) {

//                 //         if (
//                 //             existingSlot.startDateTime < newEnd &&
//                 //             existingSlot.endDateTime > newStart
//                 //         ) {
//                 //             return res.status(400).json({
//                 //                 success: false,
//                 //                 message: `Conflict with existing schedule: ${moment(existingSlot.startDateTime).format("DD MMM YYYY, hh:mm A")} → ${moment(existingSlot.endDateTime).format("DD MMM YYYY, hh:mm A")}`,
//                 //                 data: null
//                 //             });
//                 //         }
//                 //     }
//                 // }

//                 // schedule.dates[slotIndex] = {
//                 //     ...schedule.dates[slotIndex]._doc,
//                 //     date: date ? new Date(date) : schedule.dates[slotIndex].date,
//                 //     day: day || schedule.dates[slotIndex].day,
//                 //     startDateTime: newStart,
//                 //     endDateTime: newEnd
//                 // };
//             }

//             await schedule.save();

//             await Officer.findByIdAndUpdate(
//                 schedule.officerId,
//                 { $addToSet: { assignSiteIds: schedule.siteId } }
//             );

//             sendScheduleUpdateEmail(schedule, schedule.officerId, schedule.siteId, "slot");

//             return res.status(200).json({
//                 success: true,
//                 message: "Schedule slots updated successfully",
//                 data: schedule
//             });
//         }

//         if (from && to && Array.isArray(times)) {

//             const fromDate = new Date(from);
//             const toDate = new Date(to);
//             const now = new Date();

//             // Preserve existing past slots
//             const pastSlots = schedule.dates.filter(slot =>
//                 new Date(slot.endDateTime) <= now
//             );

//             const dates = [];
//             let currentDate = moment(fromDate);

//             while (currentDate.isSameOrBefore(toDate, "day")) {

//                 const currentDay = currentDate.format("dddd");

//                 const matchingTime = times.find(
//                     t => t.day.toLowerCase() === currentDay.toLowerCase()
//                 );

//                 if (matchingTime) {

//                     const [startH, startM] = matchingTime.startTime
//                         .split(":")
//                         .map(Number);

//                     const [endH, endM] = matchingTime.endTime
//                         .split(":")
//                         .map(Number);

//                     const startDT = moment.utc(currentDate)
//                         .hours(startH)
//                         .minutes(startM)
//                         .seconds(0)
//                         .milliseconds(0);

//                     let endDT = moment.utc(currentDate)
//                         .hours(endH)
//                         .minutes(endM)
//                         .seconds(0)
//                         .milliseconds(0);

//                     if (endDT.isSameOrBefore(startDT)) {
//                         endDT.add(1, "day");
//                     }

//                     if (endDT.toDate() > now) {
//                         dates.push({
//                             date: currentDate.toDate(),
//                             day: currentDay,
//                             startDateTime: startDT.toDate(),
//                             endDateTime: endDT.toDate()
//                         });
//                     }
//                 }

//                 currentDate.add(1, "day");
//             }

//             if (dates.length === 0) {
//                 schedule.postItem = postItem || schedule.postItem;
//                 schedule.instruction = instruction || schedule.instruction;
//                 schedule.siteId = siteId || schedule.siteId;
//                 schedule.officerId = officerId || schedule.officerId;
//                 schedule.from = fromDate;
//                 schedule.to = toDate;
//                 schedule.status = status !== undefined ? status : schedule.status;

//                 await schedule.save();

//                 return res.status(200).json({
//                     success: true,
//                     message: "Past schedule updated successfully.",
//                     data: schedule
//                 });
//             }

//             const otherSchedules = await Schedule.find({
//                 _id: { $ne: scheduleId },
//                 officerId: officerId || schedule.officerId
//             });

//             const conflicts = [];

//             for (const newSlot of dates) {

//                 for (const otherSchedule of otherSchedules) {

//                     for (const existingSlot of otherSchedule.dates) {

//                         if (new Date(existingSlot.endDateTime) <= now) {
//                             continue;
//                         }

//                         if (
//                             existingSlot.startDateTime < newSlot.endDateTime &&
//                             existingSlot.endDateTime > newSlot.startDateTime
//                         ) {
//                             conflicts.push(existingSlot);
//                         }
//                     }
//                 }
//             }

//             if (conflicts.length > 0) {

//                 const formatted = conflicts.map(slot =>
//                     `${moment(slot.startDateTime).format("DD MMM YYYY, hh:mm A")} → ${moment(slot.endDateTime).format("DD MMM YYYY, hh:mm A")}`
//                 );

//                 return res.status(400).json({
//                     success: false,
//                     message: `Officer already scheduled during: ${formatted.join(" | ")}`,
//                     data: null
//                 });
//             }

//             schedule.postItem = postItem || schedule.postItem;
//             schedule.instruction = instruction || schedule.instruction;
//             schedule.siteId = siteId || schedule.siteId;
//             schedule.officerId = officerId || schedule.officerId;
//             schedule.from = fromDate;
//             schedule.to = toDate;

//             schedule.dates = [
//                 ...pastSlots,
//                 ...dates
//             ].sort((a, b) =>
//                 new Date(a.startDateTime) - new Date(b.startDateTime)
//             );

//             schedule.status = status !== undefined ? status : schedule.status;

//             await schedule.save();

//             await Officer.findByIdAndUpdate(
//                 schedule.officerId,
//                 {
//                     $addToSet: {
//                         assignSiteIds: schedule.siteId
//                     }
//                 }
//             );

//             sendScheduleUpdateEmail(
//                 schedule,
//                 schedule.officerId,
//                 schedule.siteId,
//                 "range"
//             );

//             return res.status(200).json({
//                 success: true,
//                 message: "Schedule updated successfully",
//                 data: schedule
//             });
//         }

//         return res.status(400).json({
//             success: false,
//             message: "Invalid request payload.",
//             data: null
//         });

//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({
//             success: false,
//             message: "Internal Server Error",
//             error: error.message
//         });
//     }
// };

module.exports.updateSchedule = async (req, res) => {
    try {
        const { scheduleId } = req.params;
        const {
            slotUpdates,
            postItem,
            instruction,
            clientId,
            siteId,
            officerId,
            absentOfficerId,
            vacationId,
            callOff,
            from,
            to,
            times,
            status
        } = req.body;

        const schedule = await Schedule.findById(scheduleId);
        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
                data: null
            });
        }

        const targetOfficerId = officerId || schedule.officerId;

        if (Array.isArray(slotUpdates) && slotUpdates.length > 0) {
            for (const slot of slotUpdates) {
                const { slotId, date, day, startDateTime, endDateTime } = slot;

                const slotIndex = schedule.dates.findIndex(
                    d => d._id.toString() === slotId
                );
                if (slotIndex === -1) continue;

                const newStart = new Date(startDateTime);
                const newEnd = new Date(endDateTime);

                const overlapQuery = {
                    _id: { $ne: scheduleId },
                    officerId: targetOfficerId,
                    dates: {
                        $elemMatch: {
                            startDateTime: { $lt: newEnd },
                            endDateTime: { $gt: newStart }
                        }
                    }
                };

                const conflictingSchedule = await Schedule.findOne(overlapQuery);
                if (conflictingSchedule) {
                    for (const existingSlot of conflictingSchedule.dates) {
                        if (existingSlot.startDateTime < newEnd && existingSlot.endDateTime > newStart) {
                            const start = moment(existingSlot.startDateTime).local().format("DD MMM YYYY, hh:mm A");
                            const end = moment(existingSlot.endDateTime).local().format("DD MMM YYYY, hh:mm A");
                            return res.status(400).json({
                                success: false,
                                message: `Conflict with existing schedule: ${start} → ${end}`,
                                data: null
                            });
                        }
                    }
                }

                schedule.dates[slotIndex].date = date ? new Date(date) : schedule.dates[slotIndex].date;
                schedule.dates[slotIndex].day = day || schedule.dates[slotIndex].day;
                schedule.dates[slotIndex].startDateTime = newStart;
                schedule.dates[slotIndex].endDateTime = newEnd;
            }

            if (postItem !== undefined) schedule.postItem = postItem;
            if (instruction !== undefined) schedule.instruction = instruction;
            if (clientId !== undefined) schedule.clientId = clientId;
            if (siteId !== undefined) schedule.siteId = siteId;
            if (officerId !== undefined) schedule.officerId = officerId;
            if (absentOfficerId !== undefined) schedule.absentOfficerId = absentOfficerId;
            if (vacationId !== undefined) schedule.vacationId = vacationId;
            if (callOff !== undefined) schedule.callOff = callOff;
            if (status !== undefined) schedule.status = status;

            await schedule.save();

            await Officer.findByIdAndUpdate(
                schedule.officerId,
                { $addToSet: { assignSiteIds: schedule.siteId } }
            );

            sendScheduleUpdateEmail(schedule, schedule.officerId, schedule.siteId, "slot");

            return res.status(200).json({
                success: true,
                message: "Schedule slots updated successfully",
                data: schedule
            });
        }

        if (from && to && Array.isArray(times)) {
            const fromMoment = moment.utc(from).startOf("day");
            const toMoment = moment.utc(to).endOf("day");
            const today = moment.utc().startOf("day");
            const generationStart = fromMoment.isBefore(today) ? today.clone() : fromMoment.clone();

            const newDateEntries = [];
            let curr = generationStart;

            while (curr.isSameOrBefore(toMoment, "day")) {
                const dayName = curr.format("dddd");
                const match = times.find(t => t.day.toLowerCase() === dayName.toLowerCase());

                if (match) {
                    const [sh, sm] = match.startTime.split(":").map(Number);
                    const [eh, em] = match.endTime.split(":").map(Number);

                    const startDateTime = curr.clone().hours(sh).minutes(sm).seconds(0).millisecond(0).toDate();
                    let endMoment = curr.clone().hours(eh).minutes(em).seconds(0).millisecond(0);

                    if (eh < sh || (eh === sh && em <= sm)) {
                        endMoment = endMoment.add(1, "day");
                    }

                    newDateEntries.push({
                        date: curr.clone().startOf("day").toDate(),
                        day: dayName,
                        startDateTime: startDateTime,
                        endDateTime: endMoment.toDate()
                    });
                }

                curr.add(1, "day");
            }

            if (newDateEntries.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No matching days found between the provided date range and time slots.",
                    data: null
                });
            }

            const datesToCheckForConflicts = newDateEntries.filter(entry =>
                moment.utc(entry.date).isSameOrAfter(today, "day")
            );

            if (datesToCheckForConflicts.length > 0) {
                const overlapQuery = {
                    _id: { $ne: scheduleId },
                    officerId: targetOfficerId,
                    dates: {
                        $elemMatch: {
                            $or: datesToCheckForConflicts.map(nd => ({
                                date: nd.date,
                                startDateTime: { $lt: nd.endDateTime },
                                endDateTime: { $gt: nd.startDateTime }
                            }))
                        }
                    }
                };

                const overlappingSchedule = await Schedule.findOne(overlapQuery);

                if (overlappingSchedule) {
                    const conflicts = [];
                    for (const newSlot of datesToCheckForConflicts) {
                        for (const existingSlot of overlappingSchedule.dates) {
                            const isOverlap =
                                existingSlot.startDateTime < newSlot.endDateTime &&
                                existingSlot.endDateTime > newSlot.startDateTime;

                            if (isOverlap) {
                                const start = moment(existingSlot.startDateTime)
                                    .local()
                                    .format("DD MMM YYYY, hh:mm A");
                                const end = moment(existingSlot.endDateTime)
                                    .local()
                                    .format("DD MMM YYYY, hh:mm A");

                                conflicts.push(`${start} → ${end}`);
                            }
                        }
                    }

                    return res.status(400).json({
                        success: false,
                        message: `Officer already scheduled during: ${[...new Set(conflicts)].join(" | ")}`,
                        data: null
                    });
                }
            }

            if (postItem !== undefined) schedule.postItem = postItem;
            if (instruction !== undefined) schedule.instruction = instruction;
            if (clientId !== undefined) schedule.clientId = clientId;
            if (siteId !== undefined) schedule.siteId = siteId;
            if (officerId !== undefined) schedule.officerId = officerId;
            if (absentOfficerId !== undefined) schedule.absentOfficerId = absentOfficerId;
            if (vacationId !== undefined) schedule.vacationId = vacationId;
            if (callOff !== undefined) schedule.callOff = callOff;
            if (status !== undefined) schedule.status = status;

            schedule.from = fromMoment.toDate();
            schedule.to = toMoment.toDate();
            const pastDateEntries = schedule.dates.filter(entry =>
                moment.utc(entry.date).isBefore(today, "day")
            );
            schedule.dates = [...pastDateEntries, ...newDateEntries];

            await schedule.save();

            await Officer.findByIdAndUpdate(
                schedule.officerId,
                { $addToSet: { assignSiteIds: schedule.siteId } }
            );

            sendScheduleUpdateEmail(
                schedule,
                schedule.officerId,
                schedule.siteId,
                "range"
            );

            return res.status(200).json({
                success: true,
                message: "Schedule updated successfully",
                data: schedule
            });
        }

        if (postItem !== undefined) schedule.postItem = postItem;
        if (instruction !== undefined) schedule.instruction = instruction;
        if (clientId !== undefined) schedule.clientId = clientId;
        if (siteId !== undefined) schedule.siteId = siteId;
        if (officerId !== undefined) schedule.officerId = officerId;
        if (absentOfficerId !== undefined) schedule.absentOfficerId = absentOfficerId;
        if (vacationId !== undefined) schedule.vacationId = vacationId;
        if (callOff !== undefined) schedule.callOff = callOff;
        if (status !== undefined) schedule.status = status;

        await schedule.save();

        await Officer.findByIdAndUpdate(
            schedule.officerId,
            { $addToSet: { assignSiteIds: schedule.siteId } }
        );

        return res.status(200).json({
            success: true,
            message: "Schedule updated successfully",
            data: schedule
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message
        });
    }
};

module.exports.editSchedule = async (req, res) => {
    try {
        const { scheduleId } = req.params;
        const { officerId, siteId } = req.body;

        const schedule = await Schedule.findById(scheduleId);
        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
                data: null
            });
        }

        const updatedSchedule = await Schedule.findByIdAndUpdate(
            scheduleId,
            { officerId, siteId },
            { new: true }
        );

        await Officer.findByIdAndUpdate(
            officerId,
            { $addToSet: { assignSiteIds: siteId } },
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Schedule updated successfully",
            data: updatedSchedule
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message
        });
    }
};

module.exports.scheduleGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Schedule.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Schedule Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Schedule Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllSchedule = async (req, res) => {
    try {
        const { start, end } = req.query;

        const pipeline = [];

        if (start && end) {
            const startDate = new Date(start);
            const endDate = new Date(end);

            pipeline.push({
                $match: {
                    dates: {
                        $elemMatch: {
                            startDateTime: { $lt: endDate },
                            endDateTime: { $gt: startDate }
                        }
                    }
                }
            });

            pipeline.push({
                $addFields: {
                    dates: {
                        $filter: {
                            input: "$dates",
                            as: "d",
                            cond: {
                                $and: [
                                    { $lt: ["$$d.startDateTime", endDate] },
                                    { $gt: ["$$d.endDateTime", startDate] }
                                ]
                            }
                        }
                    }
                }
            });
        }

        pipeline.push(
            {
                $lookup: {
                    from: "sites",
                    localField: "siteId",
                    foreignField: "_id",
                    as: "siteId"
                }
            },
            {
                $unwind: {
                    path: "$siteId",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "clients",
                    localField: "siteId.clientId",
                    foreignField: "_id",
                    as: "client"
                }
            },
            {
                $unwind: {
                    path: "$client",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: "officers",
                    localField: "officerId",
                    foreignField: "_id",
                    as: "officer"
                }
            },
            {
                $unwind: {
                    path: "$officer",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $project: {
                    postItem: 1,
                    instruction: 1,
                    clientId: 1,
                    absentOfficerId: 1,
                    vacationId: 1,
                    callOff: 1,
                    isOfficerDeleted: 1,
                    from: 1,
                    to: 1,
                    dates: 1,
                    status: 1,
                    createdAt: 1,
                    updatedAt: 1,

                    siteId: {
                        _id: "$siteId._id",
                        siteName: "$siteId.siteName",
                        address1: "$siteId.address1",
                        city: "$siteId.city",
                        state: "$siteId.state",
                        postalCode: "$siteId.postalCode",
                        clientId: {
                            _id: "$client._id",
                            companyName: "$client.companyName",
                            emailAddress: "$client.emailAddress",
                            phoneNumber: "$client.phoneNumber",
                            address1: "$client.address1",
                            city: "$client.city",
                            state: "$client.state",
                            postalCode: "$client.postalCode"
                        }
                    },

                    officerId: {
                        _id: "$officer._id",
                        firstName: "$officer.firstName",
                        lastName: "$officer.lastName",
                        emailAddress: "$officer.emailAddress",
                        userName: "$officer.userName",
                        phoneNumber: "$officer.phoneNumber",
                        address1: "$officer.address1",
                        city: "$officer.city",
                        state: "$officer.state",
                        postalCode: "$officer.postalCode",
                        country: "$officer.country",
                        isActive: "$officer.isActive"
                    }
                }
            },
            {
                $sort: {
                    createdAt: -1
                }
            }
        );

        const schedules = await Schedule.aggregate(pipeline);

        return res.status(200).json({
            success: true,
            message: "Schedule Get Successfully.",
            data: schedules
        });

    } catch (error) {
        console.error("getAllSchedule:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};

// module.exports.getAllSchedule = async (req, res) => {
//     try {
//         const { start, end } = req.query;

//         let query = {};

//         if (start && end) {
//             const startDate = new Date(start);
//             const endDate = new Date(end);

//             query = {
//                 dates: {
//                     $elemMatch: {
//                         startDateTime: { $lt: endDate },
//                         endDateTime: { $gt: startDate }
//                     }
//                 }
//             };
//         }

//         let getData = await Schedule.find(query)
//             .select(
//                 "postItem instruction clientId siteId officerId absentOfficerId vacationId callOff isOfficerDeleted from to dates status createdAt updatedAt"
//             )
//             .populate({
//                 path: "siteId",
//                 select: "siteName address1 city state postalCode clientId",
//                 populate: {
//                     path: "clientId",
//                     select: "companyName emailAddress phoneNumber"
//                 }
//             })
//             .populate({
//                 path: "officerId",
//                 select: "firstName lastName emailAddress userName phoneNumber address1 city state postalCode country isActive"
//             })
//             .sort({ createdAt: -1 })
//             .lean();

//         if (start && end) {
//             const startDate = new Date(start);
//             const endDate = new Date(end);

//             getData = getData
//                 .map(schedule => {
//                     schedule.dates = schedule.dates.filter(date =>
//                         date.startDateTime < endDate &&
//                         date.endDateTime > startDate
//                     );

//                     return schedule;
//                 })
//                 .filter(schedule => schedule.dates.length > 0);
//         }

//         return res.status(200).json({
//             success: true,
//             message: "Schedule Get Successfully.",
//             data: getData
//         });

//     } catch (error) {
//         console.error("getAllSchedule error:", error);

//         return res.status(500).json({
//             success: false,
//             message: "Internal Server Error",
//             data: null
//         });
//     }
// };

module.exports.getAllScheduleByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const { last7days, siteId } = req.query;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let matchCondition = { officerId: new mongoose.Types.ObjectId(userId) };
        if (siteId) {
            matchCondition.siteId = new mongoose.Types.ObjectId(siteId);
        }
        let dateFilterCondition;

        if (last7days === "true") {
            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const endOfToday = new Date(today);
            endOfToday.setHours(23, 59, 59, 999);

            matchCondition["dates.date"] = { $gte: sevenDaysAgo, $lte: endOfToday };

            dateFilterCondition = {
                $and: [
                    { $gte: ["$$d.date", sevenDaysAgo] },
                    { $lte: ["$$d.date", endOfToday] }
                ]
            };
        } else {
            matchCondition["dates.date"] = { $gte: today };

            dateFilterCondition = { $gte: ["$$d.date", today] };
        }

        const getData = await Schedule.aggregate([
            { $match: matchCondition },
            {
                $addFields: {
                    dates: {
                        $filter: {
                            input: "$dates",
                            as: "d",
                            cond: dateFilterCondition
                        }
                    }
                }
            }
        ]);

        await Schedule.populate(getData, [
            {
                path: "siteId",
                select: "siteName address1 city state postalCode clientId",
                populate: {
                    path: "clientId",
                    select: "companyName emailAddress phoneNumber"
                }
            },
            {
                path: "officerId",
                select: "firstName emailAddress phoneNumber address1 city state postalCode country isActive"
            }
        ]);

        const updatedData = getData.map(schedule => {
            const siteName = schedule.siteId?.siteName || "";
            const updatedDates = schedule.dates.map(date => ({
                ...date,
                siteName
            }));
            return {
                ...schedule,
                dates: updatedDates
            };
        });

        response.success = true;
        response.message = last7days === "true"
            ? "Past 7 Days Schedule fetched successfully."
            : "Schedule fetched successfully.";
        response.data = updatedData;
        res.status(200).json(response);
    } catch (error) {
        console.error("getAllScheduleByUserId error:", error);
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
};

module.exports.scheduleDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const deletedSchedule = await Schedule.findByIdAndDelete(_id);

        if (!deletedSchedule) {
            response.success = false;
            response.message = "Schedule Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            await ActiveSession.updateMany(
                {
                    userId: deletedSchedule.officerId,
                    clientSiteId: deletedSchedule.siteId,
                    isActive: true
                },
                {
                    isActive: false,
                    lastActivity: new Date()
                }
            );

            const existingSchedule = await Schedule.findOne({
                officerId: deletedSchedule.officerId,
                siteId: deletedSchedule.siteId,
            });

            if (!existingSchedule) {
                await Officer.updateOne(
                    {
                        _id: deletedSchedule.officerId,
                    },
                    {
                        $pull: {
                            assignSiteIds: deletedSchedule.siteId,
                        },
                    }
                );
            }

            response.success = true;
            response.message = "Schedule Deleted Successfully.";
            response.data = deletedSchedule;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.filter = async (req, res) => {
    try {
        const { siteId, officerId, shiftType, start, end } = req.query;

        const matchCondition = {};
        if (siteId) matchCondition.siteId = new mongoose.Types.ObjectId(siteId);
        if (officerId) matchCondition.officerId = new mongoose.Types.ObjectId(officerId);

        const pipeline = [
            { $match: matchCondition },

            { $unwind: "$dates" }
        ];

        if (start && end) {
            const startDate = new Date(start);
            const endDate = new Date(end);

            pipeline.push({
                $match: {
                    "dates.startDateTime": { $lt: endDate },
                    "dates.endDateTime": { $gt: startDate }
                }
            });
        }

        if (shiftType) {
            let condition;

            if (shiftType === "day") {
                condition = {
                    $lt: [
                        { $hour: "$dates.startDateTime" },
                        10
                    ]
                };
            } else if (shiftType === "swing") {
                condition = {
                    $and: [
                        {
                            $gte: [
                                { $hour: "$dates.startDateTime" },
                                10
                            ]
                        },
                        {
                            $lt: [
                                { $hour: "$dates.startDateTime" },
                                18
                            ]
                        }
                    ]
                };
            } else if (shiftType === "graveyard") {
                condition = {
                    $gte: [
                        { $hour: "$dates.startDateTime" },
                        18
                    ]
                };
            }

            if (condition) {
                pipeline.push({
                    $match: {
                        $expr: condition
                    }
                });
            }
        }

        pipeline.push(
            {
                $group: {
                    _id: "$_id",
                    postItem: { $first: "$postItem" },
                    instruction: { $first: "$instruction" },
                    clientId: { $first: "$clientId" },
                    siteId: { $first: "$siteId" },
                    officerId: { $first: "$officerId" },
                    absentOfficerId: { $first: "$absentOfficerId" },
                    vacationId: { $first: "$vacationId" },
                    callOff: { $first: "$callOff" },
                    isOfficerDeleted: { $first: "$isOfficerDeleted" },
                    from: { $first: "$from" },
                    to: { $first: "$to" },
                    status: { $first: "$status" },
                    createdAt: { $first: "$createdAt" },
                    updatedAt: { $first: "$updatedAt" },
                    dates: { $push: "$dates" }
                }
            },
            {
                $sort: {
                    createdAt: -1
                }
            }
        );

        const schedules = await Schedule.aggregate(pipeline);

        await Schedule.populate(schedules, [
            {
                path: "siteId",
                select: "siteName address1 city state postalCode clientId",
                populate: {
                    path: "clientId",
                    select: "companyName emailAddress phoneNumber"
                }
            },
            {
                path: "officerId",
                //match: { isActive: true },
                select:
                    "firstName lastName userName emailAddress phoneNumber address1 city state postalCode country isActive isArmed"
            }
        ]);

        return res.status(200).json({
            success: true,
            message: "Schedules filtered successfully.",
            data: schedules
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};

module.exports.filterSchedules = async (req, res) => {
    try {
        const { officerId, startDate, endDate } = req.body;

        const start = new Date(startDate);
        const end = new Date(endDate);

        const schedules = await Schedule.aggregate([
            {
                $match: {
                    officerId: new mongoose.Types.ObjectId(officerId),
                    $or: [
                        { from: { $lte: end }, to: { $gte: start } },
                    ],
                },
            },
            {
                $addFields: {
                    filteredDates: {
                        $filter: {
                            input: "$dates",
                            as: "d",
                            cond: {
                                $and: [
                                    { $gte: ["$$d.date", start] },
                                    { $lte: ["$$d.date", end] },
                                ],
                            },
                        },
                    },
                },
            },
            {
                $match: {
                    "filteredDates.0": { $exists: true },
                },
            },
            {
                $lookup: {
                    from: "officers",
                    localField: "officerId",
                    foreignField: "_id",
                    as: "officer",
                },
            },
            {
                $unwind: {
                    path: "$officer",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $lookup: {
                    from: "sites",
                    localField: "siteId",
                    foreignField: "_id",
                    as: "site",
                },
            },
            {
                $unwind: {
                    path: "$site",
                    preserveNullAndEmptyArrays: true,
                },
            },
            {
                $project: {
                    postItem: 1,
                    instruction: 1,
                    from: 1,
                    to: 1,
                    filteredDates: 1,
                    "officer._id": 1,
                    "officer.firstName": 1,
                    "officer.lastName": 1,
                    "site._id": 1,
                    "site.siteName": 1,
                },
            },
        ]);

        return res.status(200).json({
            success: true,
            message: "Filtered schedules fetched successfully",
            data: schedules,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
        });
    }
};

module.exports.getCallOffSchedules = async (req, res) => {
    try {
        const schedules = await Schedule.find({ callOff: true })
            .populate('officerId', 'firstName lastName')
            .populate('absentOfficerId', 'firstName lastName')
            .populate('siteId', 'siteName address1 city state postalCode');
        return res.status(200).json({
            success: true,
            message: "Call-off schedules fetched successfully",
            data: schedules,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
        });
    }
};

module.exports.getSchedulesByVacationId = async (req, res) => {
    try {
        const { vacationId } = req.params;

        const schedules = await Schedule.find({
            vacationId: vacationId,
        })
            .sort({ "dates.date": 1 })
            .populate("siteId", "siteName")
            .populate("officerId", "firstName lastName emailAddress phoneNumber");

        return res.status(200).json({
            success: true,
            message: "Schedule Fetched Successfully.",
            count: schedules.length,
            data: schedules,
        });
    } catch (error) {
        console.error("Error fetching schedules by vacationId:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error: error.message,
        });
    }
};