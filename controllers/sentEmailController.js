const SentEmailLeads = require("../models/sentEmailLeadsModel");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");
const { deleteNotificationsByContext } = require("../services/notificationCleanupService");

exports.createSentEmailLead = async (req, res) => {
    try {
        const sentEmailLead = await SentEmailLeads.create(req.body);

        res.status(201).json({
            success: true,
            message: "Sent email lead created successfully.",
            data: sentEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error creating sent email lead.",
            error: error.message
        });
    }
};

exports.getAllSentEmailLeads = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;

        const filter = { isArchived: { $ne: true } };
        const { isClosed } = req.query;
        if (isClosed !== undefined && !["true", "false"].includes(isClosed)) {
            return res.status(400).json({
                success: false,
                message: "isClosed must be true or false.",
            });
        }
        if (isClosed === "true") {
            filter.isClosed = true;
        } else if (isClosed === "false") {
            filter.isClosed = { $ne: true };
        }

        const pipeline = [
            { $match: filter },
            {
                $lookup: {
                    from: "emailmessages",
                    let: { leadId: "$_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$contextId", "$$leadId"] } } },
                        { $sort: { createdAt: -1 } },
                        { $limit: 1 },
                        { $project: { direction: 1, createdAt: 1 } }
                    ],
                    as: "lastEmail"
                }
            },
            {
                $addFields: {
                    needsAttention: { $eq: [{ $arrayElemAt: ["$lastEmail.direction", 0] }, "inbound"] },
                    lastEmailDirection: { $arrayElemAt: ["$lastEmail.direction", 0] },
                    lastEmailAt: { $arrayElemAt: ["$lastEmail.createdAt", 0] }
                }
            },
            { $sort: { needsAttention: -1, createdAt: -1 } },
            {
                $lookup: {
                    from: "followupnames",
                    localField: "followUpBy",
                    foreignField: "_id",
                    as: "followUpBy",
                },
            },
            { $unwind: { path: "$followUpBy", preserveNullAndEmptyArrays: true } },
        ];

        if (page && limit) pipeline.push({ $skip: (page - 1) * limit }, { $limit: limit });

        const sentEmailLeads = await SentEmailLeads.aggregate(pipeline);
        const total = await SentEmailLeads.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Sent email leads retrieved successfully.",
            data: sentEmailLeads,
            pagination: page && limit ? { total, page, limit, totalPages: Math.ceil(total / limit) } : null
        });
    } catch (error) {
        res.status(400).json({ success: false, message: "Error retrieving sent email leads.", error: error.message });
    }
};

exports.getSentEmailLeadById = async (req, res) => {
    try {
        const sentEmailLead = await SentEmailLeads.findById(req.params.id)
            .populate("followUpBy", "name");

        if (!sentEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Sent email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Sent email lead retrieved successfully.",
            data: sentEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error retrieving sent email lead.",
            error: error.message
        });
    }
};

exports.updateSentEmailLead = async (req, res) => {
    try {
        const sentEmailLead = await SentEmailLeads.findByIdAndUpdate(req.params.id, req.body, { new: true });

        if (!sentEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Sent email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Sent email lead updated successfully.",
            data: sentEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error updating sent email lead.",
            error: error.message
        });
    }
};

exports.deleteSentEmailLead = async (req, res) => {
    try {
        const sentEmailLead = await SentEmailLeads.findById(req.params.id);

        if (!sentEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Sent email lead not found."
            });
        }

        const [deletedEmails, deletedNotifications] = await Promise.all([
            deleteEmailThreadsByContext(sentEmailLead._id, ["SentEmail"]),
            deleteNotificationsByContext(sentEmailLead._id, "SentEmail"),
        ]);
        const deletedSentEmailLead = await SentEmailLeads.findByIdAndDelete(
            sentEmailLead._id
        );

        if (!deletedSentEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Sent email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Sent email lead deleted successfully.",
            data: deletedSentEmailLead,
            ...deletedEmails,
            ...deletedNotifications,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error deleting sent email lead.",
            error: error.message
        });
    }
};

exports.filterSentEmailLeads = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { status, type, name, isArchived, isClosed } = req.query;
        const filter = {};

        if (isArchived !== undefined && !["true", "false"].includes(isArchived)) {
            return res.status(400).json({
                success: false,
                message: "isArchived must be true or false.",
            });
        }

        if (isClosed !== undefined && !["true", "false"].includes(isClosed)) {
            return res.status(400).json({
                success: false,
                message: "isClosed must be true or false.",
            });
        }

        if (isArchived === "true") {
            filter.isArchived = true;
        } else if (isArchived === "false") {
            filter.isArchived = { $ne: true };
        }

        if (isClosed === "true") {
            filter.isClosed = true;
        } else if (isClosed === "false") {
            filter.isClosed = { $ne: true };
        }

        if (status) {
            filter.status = status;
        }

        if (type) {
            filter.type = type;
        }

        if (name) {
            filter.$or = [
                { name: { $regex: name, $options: "i" } },
                { email: { $regex: name, $options: "i" } },
                { senderEmail: { $regex: name, $options: "i" } },
                { company: { $regex: name, $options: "i" } },
                { "contactPersons.name": { $regex: name, $options: "i" } },
                { "contactPersons.email": { $regex: name, $options: "i" } }
            ];
        }

        const pipeline = [
            { $match: filter },
            {
                $lookup: {
                    from: "emailmessages",
                    let: { leadId: "$_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$contextId", "$$leadId"] } } },
                        { $sort: { createdAt: -1 } },
                        { $limit: 1 },
                        { $project: { direction: 1, createdAt: 1 } }
                    ],
                    as: "lastEmail"
                }
            },
            {
                $addFields: {
                    needsAttention: { $eq: [{ $arrayElemAt: ["$lastEmail.direction", 0] }, "inbound"] },
                    lastEmailDirection: { $arrayElemAt: ["$lastEmail.direction", 0] },
                    lastEmailAt: { $arrayElemAt: ["$lastEmail.createdAt", 0] }
                }
            },
            { $sort: { needsAttention: -1, createdAt: -1 } },
            {
                $lookup: {
                    from: "followupnames",
                    localField: "followUpBy",
                    foreignField: "_id",
                    as: "followUpBy",
                },
            },
            { $unwind: { path: "$followUpBy", preserveNullAndEmptyArrays: true } },
        ];

        pipeline.push({ $skip: skip }, { $limit: limit });

        const sentEmailLeads = await SentEmailLeads.aggregate(pipeline);

        res.status(200).json({
            success: true,
            message: "Sent email leads filtered successfully.",
            data: sentEmailLeads,
            pagination: {
                total: await SentEmailLeads.countDocuments(filter),
                page,
                limit
            }
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error filtering sent email leads.",
            error: error.message
        });
    }
};
