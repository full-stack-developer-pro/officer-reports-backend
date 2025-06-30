const moment = require('moment-timezone');
const Schedule = require('../models/scheduleModel');
const Officer = require('../models/officersModel');
const Site = require('../models/sitesModel');
const response = require("../services/response");
const { sendEmail } = require('../services/emailService');

module.exports.createSchedule = async (req, res) => {
    const { siteId, officerId, from, to, body, sameTimeForAllDays, differentTimeForDays, times } = req.body;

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

        const dates = [];

        if (sameTimeForAllDays || differentTimeForDays) {
            if (!Array.isArray(times) || times.length < 7) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide timing details for all 7 days.",
                    data: null
                });
            }

            let currentDate = moment(fromDate);

            while (currentDate.isSameOrBefore(toDate, 'day')) {
                const currentDay = currentDate.format('dddd');
                const matchingTime = times.find(t => t.day.toLowerCase() === currentDay.toLowerCase());

                if (!matchingTime) {
                    return res.status(400).json({
                        success: false,
                        message: `Timing for '${currentDay}' is missing in the 'times' array.`,
                        data: null
                    });
                }

                const [startHours, startMinutes] = matchingTime.startTime.split(':').map(Number);
                const [endHours, endMinutes] = matchingTime.endTime.split(':').map(Number);

                const shiftStart = moment(currentDate).utc().hours(startHours).minutes(startMinutes).seconds(0);
                let shiftEnd = moment(currentDate).utc().hours(endHours).minutes(endMinutes).seconds(0)

                if (shiftEnd.isSameOrBefore(shiftStart)) {
                    shiftEnd.add(1, 'day');
                }

                dates.push({
                    date: currentDate.toDate(),
                    day: currentDay,
                    startTime: matchingTime.startTime,
                    endTime: matchingTime.endTime,
                    startDateTime: shiftStart.toDate(),
                    endDateTime: shiftEnd.toDate()
                });

                currentDate.add(1, 'day');
            }
        } else {
            return res.status(400).json({
                success: false,
                message: "Please specify either 'Same Time For All Days' or 'Different Time For Days'.",
                data: null
            });
        }

        const schedule = new Schedule({
            siteId,
            officerId,
            from: fromDate,
            to: toDate,
            body,
            sameTimeForAllDays,
            differentTimeForDays,
            dates
        });

        await schedule.save();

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
            message: "An error occurred while creating the schedule.",
            data: null
        });
    }
};

// module.exports.createSchedule = async (req, res) => {
//     const { siteId, officerId, from, to, body, sameTimeForAllDays, differentTimeForDays, times } = req.body;

//     const fromDate = new Date(from);
//     const toDate = new Date(to);

//     try {
//         const overlappingSchedule = await Schedule.findOne({
//             officerId,
//             $or: [
//                 { from: { $lt: toDate }, to: { $gt: fromDate } },
//                 { from: { $gte: fromDate, $lt: toDate } },
//                 { to: { $gt: fromDate, $lte: toDate } },
//                 { from: { $lte: fromDate }, to: { $gte: toDate } }
//             ]
//         });


//         if (overlappingSchedule) {
//             return res.status(400).json({
//                 success: false,
//                 message: "This officer already has a schedule during the specified time period.",
//                 data: null
//             });
//         }

//         const dates = [];

//         if (sameTimeForAllDays) {
//             if (!Array.isArray(times) || times.length < 7) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Please provide timing details for all 7 days.",
//                     data: null
//                 });
//             }

//             let currentDate = moment(fromDate);
//             while (currentDate.isSameOrBefore(toDate, 'day')) {
//                 const currentDay = currentDate.format('dddd');
//                 const matchingTime = times.find(t => t.day.toLowerCase() === currentDay.toLowerCase());

//                 if (!matchingTime) {
//                     return res.status(400).json({
//                         success: false,
//                         message: `Timing for '${currentDay}' is missing in the 'times' array.`,
//                         data: null
//                     });
//                 }

//                 dates.push({
//                     date: currentDate.toDate(),
//                     day: currentDay,
//                     startTime: matchingTime.startTime,
//                     endTime: matchingTime.endTime
//                 });

//                 currentDate.add(1, 'days');
//             }
//         } else if (differentTimeForDays) {
//             if (!Array.isArray(times) || times.length < 7) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Please provide timing details for all 7 days.",
//                     data: null
//                 });
//             }

//             let currentDate = moment(fromDate);
//             while (currentDate.isSameOrBefore(toDate, 'day')) {
//                 const currentDay = currentDate.format('dddd');
//                 const matchingTime = times.find(t => t.day.toLowerCase() === currentDay.toLowerCase());

//                 if (!matchingTime) {
//                     return res.status(400).json({
//                         success: false,
//                         message: `Timing for '${currentDay}' is missing in the 'times' array.`,
//                         data: null
//                     });
//                 }

//                 dates.push({
//                     date: currentDate.toDate(),
//                     day: currentDay,
//                     startTime: matchingTime.startTime,
//                     endTime: matchingTime.endTime
//                 });

//                 currentDate.add(1, 'days');
//             }
//         }
//         else {
//             return res.status(400).json({
//                 success: false,
//                 message: "Please specify either 'Same Time For All Days' or 'Different Time For Days'.",
//                 data: null
//             });
//         }

//         const schedule = new Schedule({
//             siteId,
//             officerId,
//             from: fromDate,
//             to: toDate,
//             body,
//             sameTimeForAllDays,
//             differentTimeForDays,
//             dates
//         });

//         await schedule.save();

//         res.status(201).json({
//             success: true,
//             message: "Schedule created successfully",
//             data: schedule
//         });

//         try {
//             const officer = await Officer.findById(officerId).populate("clientId");
//             const site = await Site.findById(siteId);

//             const officerEmail = officer.emailAddress;
//             const clientEmail = officer.clientId.emailAddress;

//             const formattedFrom = moment(schedule.from).format('DD/MM/YYYY');
//             const formattedTo = moment(schedule.to).format('DD/MM/YYYY');

//             officerEmailContent = `
//     <h3>Hello ${officer.firstName}</h3>
//     <p>You have been assigned a new schedule at <strong>${site.siteName}</strong>.</p>
//     <ul>
//         <li><strong>Start Date:</strong> ${formattedFrom}</li>
//         <li><strong>End Date:</strong> ${formattedTo}</li>
//     </ul>
//     <p><strong>Schedule Breakdown:</strong></p>
//     <ul>
//         ${schedule.dates.map(d => `
//             <li>${moment(d.date).format('DD/MM/YYYY')} (${d.day}): ${d.startTime} to ${d.endTime}</li>
//         `).join('')}
//     </ul>
// `;

//             clientEmailContent = `
//     <h3>New Officer Schedule Assigned</h3>
//     <p>An officer has been scheduled for the following details:</p>
//     <ul>
//         <li><strong>Officer Name:</strong> ${officer.firstName} ${officer.lastName}</li>
//         <li><strong>Site Name:</strong> ${site.siteName}</li>
//         <li><strong>Start Date:</strong> ${formattedFrom}</li>
//         <li><strong>End Date:</strong> ${formattedTo}</li>
//     </ul>
//     <p><strong>Schedule Breakdown:</strong></p>
//     <ul>
//         ${schedule.dates.map(d => `
//             <li>${moment(d.date).format('DD/MM/YYYY')} (${d.day}): ${d.startTime} to ${d.endTime}</li>
//         `).join('')}
//     </ul>
// `;
//             await Promise.all([
//                 sendEmail(officerEmail, 'New Schedule Assigned', officerEmailContent),
//                 sendEmail(clientEmail, 'New Officer Schedule', clientEmailContent)
//             ]);

//         } catch (emailErr) {
//             console.error("Error sending emails:", emailErr);
//         }
//     } catch (err) {
//         console.error(err);
//         return res.status(500).json({
//             success: false,
//             message: "An error occurred while creating the schedule.",
//             data: null
//         });
//     }
// };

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
        const getData = await Schedule.find()
            .populate({
                path: 'siteId',
                select: 'siteName'
            })
            .populate({
                path: 'officerId',
                select: 'firstName emailAddress phoneNumber'
            });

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

module.exports.getAllScheduleByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const getData = await Schedule.find({ officerId: userId })
            .populate({
                path: 'siteId',
                select: 'siteName'
            })
            .populate({
                path: 'officerId',
                select: 'firstName emailAddress phoneNumber'
            });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Schedule Not Found.";
            response.data = null;
            res.status(404).json(response);
        }

        const updatedData = getData.map(schedule => {
            const siteName = schedule.siteId.siteName;
            const updatedDates = schedule.dates.map(date => ({
                ...date.toObject(),
                siteName
            }));
            return {
                ...schedule.toObject(),
                dates: updatedDates
            };
        });

        response.success = true;
        response.message = "Schedule Get Successfully.";
        response.data = updatedData;
        res.status(200).json(response);
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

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

        const query = {};
        if (siteId) query.siteId = siteId;
        if (officerId) query.officerId = officerId;


        const schedules = await Schedule.find(query)
            .populate({
                path: 'siteId',
                select: 'siteName'
            })
            .populate({
                path: 'officerId',
                select: 'firstName emailAddress phoneNumber'
            });

        return res.status(200).json({ success: true, message: "Filtered Successfully.", data: schedules });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};