const response = require('../services/response');
const ClockInOut = require("../models/clockInOutModel");

module.exports.startShift = async (req, res) => {
    const { userId, clientSiteId } = req.body;

    try {
        const newClockIn = new ClockInOut({
            userId,
            clientSiteId,
            inDate: new Date().toISOString(),
            inDateLocal: new Date().toLocaleString(),
            isComplete: false,
            minutesBetween: 0,
        });

        await newClockIn.save();
        res.status(201).json({ message: "Shift started.", newClockIn });
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error.", error });
    }
};

module.exports.endShift = async (req, res) => {
    const { userId } = req.body;

    try {
        const currentShift = await ClockInOut.findOne({
            userId,
            isComplete: false,
        });

        if (!currentShift) {
            return res.status(400).json({ message: "No active shift found" });
        }

        currentShift.outDate = new Date().toISOString();
        currentShift.outDateLocal = new Date().toLocaleString();
        currentShift.isComplete = true;

        const minutesBetween = Math.floor(
            (new Date(currentShift.outDate) - new Date(currentShift.inDate)) / 60000
        );
        currentShift.minutesBetween = minutesBetween;

        await currentShift.save();
        res.status(200).json({ message: "Shift ended successfully", currentShift });
    } catch (error) {
        res.status(500).json({ message: "Failed to end shift", error });
    }
};

module.exports.getClockInOut = async (req, res) => {
    try {
        const { clientSiteId } = req.params;

        const getData = await ClockInOut.find({ clientSiteId: clientSiteId });

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Data Not Found.";
            response.data = null;
            response.clientSiteId = null;
            return res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Data retrieved Successfully.";
            response.data = getData;
            response.clientSiteId = clientSiteId;
            return res.status(200).json(response);
        }
    } catch (error) {
        const response = {
            success: false,
            message: "Internal Server Error",
            data: null,
        };
        return res.status(500).json(response);
    }
};

module.exports.getAll = async (req, res) => {
    try {
        const getData = await ClockInOut.find()
            .populate({
                path: "clientSiteId",
                select: "siteName"
            })
            .populate({
                path: "userId",
                select: "firstName lastName userName employeeNumber clientId",
                populate: { path: "clientId", select: "companyName" }
            });

        const validData = getData.filter(record => record.userId);

        if (!validData || validData.length === 0) {
            return res.status(200).json({
                success: true,
                msg: "No valid Clock In Out Data Found",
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
            const totalHours = Math.floor(userData.totalMinutes / 60);
            const remainingMinutes = userData.totalMinutes % 60;
            return {
                userId: userData.userId,
                records: userData.records,
                totalMinutes: userData.totalMinutes,
                totalHours,
                remainingMinutes
            };
        });

        return res.status(200).json({
            success: true,
            msg: "Data retrieved successfully",
            data: result
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            msg: "Internal Server Error",
            data: null
        });
    }
};




