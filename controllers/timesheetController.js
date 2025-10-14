const TimeSheet = require("../models/timesheetModel");

module.exports.createTimeSheet = async (req, res) => {
    try {
        const { userId, clientSiteId, comment, startDateTime, endDateTime, totalHours } = req.body;

        const sheetData = await TimeSheet.create({
            userId, clientSiteId, comment, startDateTime, endDateTime, totalHours
        });

        const saveddata = await sheetData.save();

        return res.status(201).json({ success: true, message: "Data Added Successfully.", data: saveddata })

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null })
    }
}

module.exports.updateTimeSheet = async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, clientSiteId, comment, startDateTime, endDateTime, totalHours } = req.body;

        const timeSheetData = await TimeSheet.findByIdAndUpdate(id, {
            userId, clientSiteId, comment, startDateTime, endDateTime, totalHours
        }, { new: true });

        if (!timeSheetData) {
            return res.status(404).json({ success: false, message: "Sheet not found", data: null });
        }

        return res.status(200).json({ success: true, message: "Data Updated Successfully", data: timeSheetData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
}

module.exports.getById = async (req, res) => {
    try {
        const { id } = req.params;

        const sheetData = await TimeSheet.findById(id)
            .populate({ path: "clientSiteId", select: "siteName" })
            .populate({ path: "userId", select: "firstName lastName emailAddress phoneNumber" });

        if (!sheetData) {
            return res.status(404).json({ success: false, message: "Data Not Found", data: null });
        }

        return res.status(200).json({ success: true, message: "Get Successfully.", data: sheetData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
}

module.exports.getByUserId = async (req, res) => {
    try {
        const { userId } = req.params;

        const sheetData = await TimeSheet.find({ userId })
            .populate({ path: "clientSiteId", select: "siteName" })
            .populate({ path: "userId", select: "firstName lastName emailAddress phoneNumber" });

        return res.status(200).json({ success: true, message: "Get Successfully.", data: sheetData });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
}

module.exports.getAll = async (req, res) => {
    try {
        const { startDate, endDate, userId } = req.query;

        const filter = {};

        if (startDate || endDate) {
            filter.createdAt = {
                $gte: startDate ? new Date(startDate) : new Date(0),
                $lte: endDate ? new Date(endDate) : new Date()
            };
        }

        if (userId) {
            filter.userId = userId;
        }

        const sheetData = await TimeSheet.find(filter)
            .sort({ createdAt: -1 })
            .populate({ path: "clientSiteId", select: "siteName" })
            .populate({ path: "userId", select: "firstName lastName emailAddress phoneNumber" });

        return res.status(200).json({
            success: true,
            message: "Timesheet data fetched successfully.",
            count: sheetData.length,
            data: sheetData
        });

    } catch (error) {
        console.error("Error fetching timesheets:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null
        });
    }
};

module.exports.deleteTimeSheet = async (req, res) => {
    try {
        const { id } = req.params;
        const timeSheetData = await TimeSheet.findByIdAndDelete(id);

        if (!timeSheetData) {
            return res.status(404).json({ success: false, message: "Data Not Found", data: null });
        }

        return res.status(200).json({ success: true, message: "Time Sheet Deleted Successfully.", data: timeSheetData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}