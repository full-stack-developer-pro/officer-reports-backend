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

module.exports.getClockInOutByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const getData = await ClockInOut.find({ userId })
                       .populate({
                        path: "clientSiteId",
                        select: "siteName"
                       })
                       .populate({
                        path: "userId",
                        select: "firstName lastName employeeNumber clientId",
                        populate: { path: "clientId", select: "companyName"}
                       });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                msg: "No Clock In Out Data Found",
                data: null
            });
        }
        const totalMinutes = getData.reduce((sum, record) => sum + (record.minutesBetween || 0), 0);

        const totalHours = Math.floor(totalMinutes / 60);
        const remainingMinutes = totalMinutes % 60;

        return res.status(200).json({
            success: true,
            msg: "Data retrieved successfully",
            data: getData,
            totalMinutes,
            totalHours,
            remainingMinutes
        });
    } catch (error) {
        console.error("Error fetching clock-in/out data:", error);
        return res.status(500).json({
            success: false,
            msg: "Internal Server Error",
            data: null
        });
    }
};


