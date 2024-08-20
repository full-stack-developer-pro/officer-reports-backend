const Schedule = require('../models/scheduleModel');
const moment = require('moment-timezone');

module.exports.createSchedule = async (req, res) => {
    try {
        const { siteId, officerId, from, to, timezone, body } = req.body;

        const fromDate = moment.tz(from, "DD/MM/YYYY HH:mm", timezone);
        const toDate = moment.tz(to, "DD/MM/YYYY HH:mm", timezone);

        if (!fromDate.isValid() || !toDate.isValid()) {
            return res.status(400).json({ success: false, message: "Invalid date format" });
        }

        if (fromDate.isAfter(toDate)) {
            return res.status(400).json({ success: false, message: "'From' date must be before 'To' date" });
        }

        const dates = [];
        let current = fromDate.clone();

        while (current.isSameOrBefore(toDate, 'day')) {
            dates.push(current.format("DD/MM/YYYY"));
            current.add(1, 'day');
        }

       
        const existingSchedules = await Schedule.find({
            officerId: officerId,
            dates: { $in: dates }
        });

        if (existingSchedules.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Officer already has a schedule on one or more of these dates",
                existingSchedules
            });
        }

        const newSchedule = new Schedule({
            siteId,
            officerId,
            from: fromDate.format("DD/MM/YYYY HH:mm"),
            to: toDate.format("DD/MM/YYYY HH:mm"),
            timezone,
            body,
            dates
        });

        const savedSchedule = await newSchedule.save();

        return res.status(201).json({ success: true, message: "Schedule created successfully", data: savedSchedule });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};

// module.exports.createSchedule = async (req, res) => {
//     try {
//         const { siteId, officerId, from, to, timezone, body } = req.body;

//         const overlappingSchedule = await Schedule.findOne({
//             officerId: officerId,
//             $or: [
//                 { from: { $lt: to, $gte: from } },
//                 { to: { $gt: from, $lte: to } },
//                 { from: { $lte: from }, to: { $gte: to } },
//             ],
//         });

//         if (overlappingSchedule) {
//             return res.status(400).json({
//                 success: false,
//                 message: "This officer already has a schedule during the specified time period.",
//                 data: null
//             });
//         }

//         const newSchedule = new Schedule({
//             siteId: siteId,
//             officerId: officerId,
//             from: from,
//             to: to,
//             timezone: timezone,
//             body: body
//         });

//         const savedSchedule = await newSchedule.save();

//         return res.status(201).json({
//             success: true,
//             message: "Schedule created successfully",
//             data: savedSchedule
//         });

//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({
//             success: false,
//             message: 'Internal Server Error',
//             data: null
//         });
//     }
// };
