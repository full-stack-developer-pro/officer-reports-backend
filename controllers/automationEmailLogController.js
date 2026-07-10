const AutomationEmailLogModel = require("../models/automationEmailLogModel");

module.exports.getEmailLogs = async (req, res) => {
    try {
        const { type, officerId, siteId, status, startDate, endDate, limit, page } = req.query;

        const filter = {};

        if (type) filter.type = type;
        if (officerId) filter.officerId = officerId;
        if (siteId) filter.siteId = siteId;
        if (status) filter.status = status;

        if (startDate || endDate) {
            filter.sentAt = {};
            if (startDate) filter.sentAt.$gte = new Date(startDate);
            if (endDate) filter.sentAt.$lte = new Date(endDate);
        }

        const skip = (page - 1) * limit;
        const logs = await AutomationEmailLogModel.find(filter)
            .populate("officerId", "firstName lastName employeeNumber")
            .populate("siteId", "siteName")
            .sort({ sentAt: -1 })
            .limit(parseInt(limit))
            .skip(skip);

        const total = await AutomationEmailLogModel.countDocuments(filter);

        return res.status(200).json({
            success: true,
            message: "Email logs retrieved successfully.",
            data: logs,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                currentPage: page,
                limit,
            },
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};

module.exports.getEmailById = async (req, res) => {
    try {
        const { id } = req.params;

        const log = await AutomationEmailLogModel.findById(id)
            .populate("officerId", "firstName lastName employeeNumber")
            .populate("siteId", "siteName");

        if (!log) {
            return res.status(404).json({
                success: false,
                message: "Email log not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Email log retrieved successfully.",
            data: log,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};
