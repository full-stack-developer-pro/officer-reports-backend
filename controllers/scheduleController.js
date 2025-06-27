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

        if (sameTimeForAllDays) {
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

                dates.push({
                    date: currentDate.toDate(),
                    day: currentDay,
                    startTime: matchingTime.startTime,
                    endTime: matchingTime.endTime
                });

                currentDate.add(1, 'days');
            }
        } else if (differentTimeForDays) {
            const totalDays = toDate.diff(fromDate, 'days') + 1;

            if (!Array.isArray(times) || times.length !== totalDays) {
                return res.status(400).json({
                    success: false,
                    message: `Please provide exactly ${totalDays} time entries in the 'times' array.`,
                    data: null
                });
            }

            let currentDate = moment(fromDate);
            for (let i = 0; i < totalDays; i++) {
                const timeObj = times[i];

                if (!timeObj.day || !timeObj.startTime || !timeObj.endTime) {
                    return res.status(400).json({
                        success: false,
                        message: "Each time entry must have 'day', 'startTime' and 'endTime'.",
                        data: null
                    });
                }

                dates.push({
                    date: currentDate.format('DD/MM/YYYY'),
                    day: timeObj.day,
                    startTime: timeObj.startTime,
                    endTime: timeObj.endTime
                });

                currentDate.add(1, 'days');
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

        // const officer = await Officer.findById(officerId).populate("clientId");
        // const site = await Site.findById(siteId);

        // const officerEmail = officer.emailAddress;
        // const clientEmail = officer.clientId.emailAddress;

        // const officerMessage = `
        //     <h3>Hello ${officer.firstName}</h3>
        //     <p>You have been assigned a new schedule:</p>
        //     <ul>
        //         <li><strong>Site Name:</strong> ${site.siteName}</li>
        //         <li><strong>Start Time:</strong> ${fromDate.format('DD/MM/YYYY HH:mm A')}</li>
        //         <li><strong>End Time:</strong> ${toDate.format('DD/MM/YYYY HH:mm A')}</li>
        //     </ul>
        // `;

        // const clientMessage = `
        //     <h3>New Officer Schedule</h3>
        //     <p>${body}</p>
        // `;

        // Promise.all([
        //     sendEmail(officerEmail, 'New Schedule Assigned', officerMessage),
        //     sendEmail(clientEmail, 'New Officer Schedule', clientMessage)
        // ]);

        return res.status(201).json({
            success: true,
            message: "Schedule created successfully",
            data: schedule
        });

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
//     const { siteId, officerId, from, to, timezone, body } = req.body;

//     const fromDate = moment.tz(from, 'DD/MM/YYYY HH:mm A', timezone);
//     const toDate = moment.tz(to, 'DD/MM/YYYY HH:mm A', timezone);

//     try {
//         const overlappingSchedule = await Schedule.findOne({
//             officerId,
//             $or: [
//                 {
//                     from: { $lt: toDate.toDate() },
//                     to: { $gt: fromDate.toDate() }
//                 },
//                 {
//                     from: { $gte: fromDate.toDate(), $lt: toDate.toDate() }
//                 },
//                 {
//                     to: { $gt: fromDate.toDate(), $lte: toDate.toDate() }
//                 },
//                 {
//                     from: { $lte: fromDate.toDate() },
//                     to: { $gte: toDate.toDate() }
//                 }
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
//         let currentDate = moment(fromDate);
//         while (currentDate.isSameOrBefore(toDate, 'day')) {
//             dates.push({
//                 date: currentDate.format('DD/MM/YYYY'),
//                 day: currentDate.format('dddd'),
//                 startTime: fromDate.format('HH:mm A'),
//                 endTime: toDate.format('HH:mm A')
//             });
//             currentDate.add(1, 'days');
//         }

//         const schedule = new Schedule({
//             siteId,
//             officerId,
//             from: fromDate.toDate(),
//             to: toDate.toDate(),
//             timezone,
//             body,
//             dates
//         });

//         await schedule.save();

//         const officer = await Officer.findById(officerId).populate("clientId");
//         const site = await Site.findById(siteId); 

//         const officerEmail = officer.emailAddress;
//         const clientEmail = officer.clientId.emailAddress;

//         const officerMessage = `
//         <h3>Hello ${officer.firstName}</h3>
//         <p>You have been assigned a new schedule:</p>
//         <ul>
//             <li><strong>Site Name:</strong> ${site.siteName}</li>
//             <li><strong>Start Time:</strong> ${fromDate.format('DD/MM/YYYY HH:mm A')}</li>
//             <li><strong>End Time:</strong> ${toDate.format('DD/MM/YYYY HH:mm A')}</li>
//             <li><strong>Timezone:</strong> ${timezone}</li>
//         </ul>
//     `;

//     const clientMessage = `
//         <h3>New Officer Schedule</h3>
//         <p>${body}</p>
//     `;

//      Promise.all([
//         sendEmail(officerEmail, 'New Schedule Assigned', officerMessage),
//         sendEmail(clientEmail, 'New Officer Schedule', clientMessage)
//     ]);

//         return res.status(201).json({
//             success: true,
//             message: "Schedule created successfully",
//             data: schedule
//         });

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