const AutomationEmailLogModel = require("../models/automationEmailLogModel");
const Vacation = require("../models/vacationRequestModel");

const populateVacationCoverageLog = (query) =>
    query
        .populate("officerId", "firstName lastName employeeNumber emailAddress")
        .populate(
            "siteId",
            "siteName address1 address2 city state postalCode geofenceCenter"
        )
        .populate("vacationId");

module.exports.getVacationCoverageLogsByOfficer = async (req, res) => {
    try {
        const officerId = req.info._id;
        const vacations = await Vacation.find({
            isDeleted: { $ne: true },
            $or: [
                {
                    vacationRequestStatus: "Approved",
                    relievingOfficerId: officerId,
                },
                {
                    vacationRequestStatus: { $ne: "Approved" },
                },
            ],
        }).select("_id");

        const approvedVacationIds = [];
        const otherVacationIds = [];
        for (const vacation of vacations) {
            if (vacation.vacationRequestStatus === "Approved") {
                approvedVacationIds.push(vacation._id);
            } else {
                otherVacationIds.push(vacation._id);
            }
        }

        const logConditions = [];
        if (approvedVacationIds.length) {
            logConditions.push({ vacationId: { $in: approvedVacationIds } });
        }
        if (otherVacationIds.length) {
            logConditions.push({
                officerId,
                vacationId: { $in: otherVacationIds },
            });
        }

        if (!logConditions.length) {
            return res.status(200).json({
                success: true,
                message: "Vacation coverage email logs retrieved successfully.",
                data: [],
            });
        }

        const logs = await populateVacationCoverageLog(
            AutomationEmailLogModel.find({
                type: "vacation-coverage",
                $or: logConditions,
            }).sort({ sentAt: -1 })
        );

        return res.status(200).json({
            success: true,
            message: "Vacation coverage email logs retrieved successfully.",
            data: logs,
        });
    } catch (error) {
        console.error("Error retrieving vacation coverage email logs:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            data: null,
        });
    }
};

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
        const logs = await populateVacationCoverageLog(
            AutomationEmailLogModel.find(filter)
                .sort({ sentAt: -1 })
                .limit(parseInt(limit))
                .skip(skip)
        );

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

        const log = await populateVacationCoverageLog(
            AutomationEmailLogModel.findById(id)
        );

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
