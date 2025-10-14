const moment = require('moment-timezone');
const Schedule = require('../models/scheduleModel');
const Officer = require('../models/officersModel');
const Site = require('../models/sitesModel');
const response = require("../services/response");
const { sendEmail } = require('../services/emailService');
const mongoose = require("mongoose");

module.exports.createSchedule = async (req, res) => {
    const { postItem, instruction, clientId, siteId, officerId, from, to, times } = req.body;

    const fromDate = new Date(from);
    const toDate = new Date(to);

    try {
        const overlappingSchedule = await Schedule.findOne({
            officerId,
            $or: [
                { from: { $lt: toDate }, to: { $gt: fromDate } },
                { from: { $gte: fromDate, $lt: toDate } },
                { to: { $gt: fromDate, $lte: toDate } },
                { from: { $lte: fromDate }, to: { $gte: toDate } }
            ]
        });

        if (overlappingSchedule) {
            return res.status(400).json({
                success: false,
                message: "This officer already has a schedule during the specified time period.",
                data: null
            });
        }

        if (!Array.isArray(times) || times.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide times array with day, startTime, and endTime.",
                data: null
            });
        }

        const dates = [];
        let currentDate = moment(fromDate);

        while (currentDate.isSameOrBefore(toDate, 'day')) {
            const currentDay = currentDate.format('dddd');
            const matchingTime = times.find(t => t.day.toLowerCase() === currentDay.toLowerCase());

            if (matchingTime) {
                const [startHours, startMinutes] = matchingTime.startTime.split(':').map(Number);
                const [endHours, endMinutes] = matchingTime.endTime.split(':').map(Number);

                const startDateTime = moment.utc(currentDate)
                    .hours(startHours)
                    .minutes(startMinutes)
                    .seconds(0)
                    .toDate();

                let endDateTime = moment.utc(currentDate)
                    .hours(endHours)
                    .minutes(endMinutes)
                    .seconds(0);

                if (endHours < startHours || (endHours === startHours && endMinutes <= startMinutes)) {
                    endDateTime = endDateTime.add(1, 'day');
                }

                dates.push({
                    date: currentDate.toDate(),
                    day: currentDay,
                    startDateTime: startDateTime,
                    endDateTime: endDateTime.toDate()
                });
            }

            currentDate.add(1, 'day');
        }

        if (dates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No matching days found between the provided date range and time slots.",
                data: null
            });
        }

        const schedule = new Schedule({
            postItem, 
            instruction,
            clientId,
            siteId,
            officerId,
            from: fromDate,
            to: toDate,
            dates
        });

        await schedule.save();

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

            const officerEmail = officer.emailAddress;
            const clientEmail = officer.clientId.emailAddress;

            const formattedFrom = moment(schedule.from).format('DD/MM/YYYY');
            const formattedTo = moment(schedule.to).format('DD/MM/YYYY');

            const scheduleBreakdown = schedule.dates.map(d => `
                <li>${moment(d.startDateTime).format('DD/MM/YYYY HH:mm')} to ${moment(d.endDateTime).format('DD/MM/YYYY HH:mm')} (${d.day})</li>
            `).join('');

            const officerEmailContent = `
                <h3>Hello ${officer.firstName}</h3>
                <p>You have been assigned a new schedule at <strong>${site.siteName}</strong>.</p>
                <ul>
                    <li><strong>Start Date:</strong> ${formattedFrom}</li>
                    <li><strong>End Date:</strong> ${formattedTo}</li>
                </ul>
                <p><strong>Schedule Breakdown:</strong></p>
                <ul>${scheduleBreakdown}</ul>
            `;

            const clientEmailContent = `
                <h3>New Officer Schedule Assigned</h3>
                <p>An officer has been scheduled for the following details:</p>
                <ul>
                    <li><strong>Officer Name:</strong> ${officer.firstName} ${officer.lastName}</li>
                    <li><strong>Site Name:</strong> ${site.siteName}</li>
                    <li><strong>Start Date:</strong> ${formattedFrom}</li>
                    <li><strong>End Date:</strong> ${formattedTo}</li>
                </ul>
                <p><strong>Schedule Breakdown:</strong></p>
                <ul>${scheduleBreakdown}</ul>
            `;

            await Promise.all([
                sendEmail(officerEmail, 'New Schedule Assigned', officerEmailContent),
                sendEmail(clientEmail, 'New Officer Schedule', clientEmailContent)
            ]);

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
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const getData = await Schedule.aggregate([
            {
                $match: {
                    "dates.date": { $gte: today }
                }
            },
            {
                $addFields: {
                    dates: {
                        $filter: {
                            input: "$dates",
                            as: "d",
                            cond: { $gte: ["$$d.date", today] }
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
                select: "firstName emailAddress phoneNumber address1 city state postalCode country"
            }
        ]);

        response.success = true;
        response.message = "Schedule Get Successfully.";
        response.data = getData;
        res.status(200).json(response);
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
};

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
                select: "firstName emailAddress phoneNumber address1 city state postalCode country"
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

        const Data = await Schedule.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Schedule Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Schedule Deleted Successfully.";
            response.data = Data;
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
        const { siteId, officerId } = req.query;

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const matchCondition = {};
        if (siteId) matchCondition.siteId = new mongoose.Types.ObjectId(siteId);
        if (officerId) matchCondition.officerId = new mongoose.Types.ObjectId(officerId);
        matchCondition["dates.date"] = { $gte: today };

        const schedules = await Schedule.aggregate([
            { $match: matchCondition },
            {
                $addFields: {
                    dates: {
                        $filter: {
                            input: "$dates",
                            as: "d",
                            cond: { $gte: ["$$d.date", today] }
                        }
                    }
                }
            }
        ]);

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
                select: "firstName emailAddress phoneNumber address1 city state postalCode country"
            }
        ]);

        return res.status(200).json({ success: true, message: "Filtered Successfully.", data: schedules });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};