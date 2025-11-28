const TimeSheet = require("../models/timesheetModel");
const TimeSheetFile = require("../models/timesheetFileModel");
const moment = require("moment");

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
        const { startDateTime, endDateTime } = req.body;

        const start = new Date(startDateTime);
        const end = new Date(endDateTime);

        const diffMs = end - start;

        if (diffMs < 0) {
            return res.status(400).json({
                success: false,
                message: "endDateTime cannot be smaller than startDateTime"
            });
        }

        const totalMinutes = Math.floor(diffMs / (1000 * 60));
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        const totalHours = `${hours} hrs ${minutes} mins`;

        const timeSheetData = await TimeSheet.findByIdAndUpdate(
            id,
            {
                startDateTime,
                endDateTime,
                totalHours
            },
            { new: true }
        );

        if (!timeSheetData) {
            return res.status(404).json({
                success: false,
                message: "Sheet not found",
                data: null
            });
        }

        return res.status(200).json({
            success: true,
            message: "Data Updated Successfully",
            data: timeSheetData
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};

module.exports.updateTimeSheetStatus = async (req, res) => {
    try {
        const { startDate, endDate, status, userId } = req.body;

        const filter = {};

        if (startDate || endDate) {
            const start = startDate ? moment(startDate).startOf("day").toDate() : new Date(0);
            const end = endDate ? moment(endDate).endOf("day").toDate() : new Date();
            filter.createdAt = { $gte: start, $lte: end };
        }

        if (userId) filter.userId = userId;

        const result = await TimeSheet.updateMany(filter, {
            officerApproval: status
        });

        res.status(200).json({
            success: true,
            message: `Timesheet status updated`,
            modifiedCount: result.modifiedCount
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error
        });
    }
};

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
            const start = startDate ? moment(startDate).startOf("day").toDate() : new Date(0);
            const end = endDate ? moment(endDate).endOf("day").toDate() : new Date();

            filter.createdAt = { $gte: start, $lte: end };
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

module.exports.timeSheetFileUpload = async (req, res) => {
    try {
        const { userId, clientSiteId } = req.body;
        const filePath = req.file.path;
        const timeSheetFileData = await TimeSheetFile.create({
            userId,
            clientSiteId,
            file: filePath
        });

        return res.status(201).json({ success: true, message: "Time Sheet File Uploaded Successfully.", data: timeSheetFileData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}

module.exports.getUserTimeSheetFiles = async (req, res) => {
    try {
        const { userId } = req.params;
        const files = await TimeSheetFile.find({ userId })
        .populate({ path: "clientSiteId", select: "siteName" })
        .populate({ path: "userId", select: "firstName lastName" });
        return res.status(200).json({ success: true, message: "Files fetched successfully.", data: files });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error.", data: null });
    }
}