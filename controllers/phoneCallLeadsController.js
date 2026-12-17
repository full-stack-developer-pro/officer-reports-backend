const PhoneCallLead = require("../models/phoneCallLeadsModel");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");
const { deleteNotificationsByContext } = require("../services/notificationCleanupService");

exports.createPhoneCallLead = async (req, res) => {
    try {
        const newPhoneCallLead = new PhoneCallLead({ ...req.body });

        const savedPhoneCallLead = await newPhoneCallLead.save();

        res.status(201).json({
            success: true,
            message: "Phone call lead created successfully.",
            data: savedPhoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.getPhoneCallLeads = async (req, res) => {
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
                    needsAttention: {
                        $eq: [
                            { $arrayElemAt: ["$lastEmail.direction", 0] },
                            "inbound"
                        ]
                    },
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

        if (page && limit) {
            pipeline.push({ $skip: (page - 1) * limit }, { $limit: limit });
        }

        const phoneCallLeads = await PhoneCallLead.aggregate(pipeline);

        const total = await PhoneCallLead.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Phone call leads retrieved successfully.",
            data: phoneCallLeads,
            pagination: page && limit ? { total, page, limit, totalPages: Math.ceil(total / limit) } : null
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal Server Error.", error });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const phoneCallLead = await PhoneCallLead.findById(id)
            .populate("followUpBy", "name");

        if (!phoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Phone call lead retrieved successfully.",
            data: phoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.updatePhoneCallLead = async (req, res) => {
    try {
        const phoneCallLead = await PhoneCallLead.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!phoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Phone call lead updated successfully.",
            data: phoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.deletePhoneCallLead = async (req, res) => {
    try {
        const phoneCallLead = await PhoneCallLead.findById(req.params.id);

        if (!phoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        const [deletedEmails, deletedNotifications] = await Promise.all([
            deleteEmailThreadsByContext(phoneCallLead._id, ["PhoneCall"]),
            deleteNotificationsByContext(phoneCallLead._id, "PhoneCall"),
        ]);
        const deletedPhoneCallLead = await PhoneCallLead.findByIdAndDelete(
            phoneCallLead._id
        );

        if (!deletedPhoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Phone call lead deleted successfully.",
            data: deletedPhoneCallLead,
            ...deletedEmails,
            ...deletedNotifications,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.filterPhoneCallLeads = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { name, status, type, isArchived, isClosed } = req.query;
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

        if (name) {
            filter.$or = [
                { name: { $regex: name, $options: "i" } },
                { email: { $regex: name, $options: "i" } },
                { company: { $regex: name, $options: "i" } },
                { "contactPersons.name": { $regex: name, $options: "i" } },
                { "contactPersons.email": { $regex: name, $options: "i" } }
            ];
        }

        if (status) {
            filter.status = status;
        }

        if (type) {
            filter.type = type;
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
                    needsAttention: {
                        $eq: [
                            { $arrayElemAt: ["$lastEmail.direction", 0] },
                            "inbound"
                        ]
                    },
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

        const phoneCallLeads = await PhoneCallLead.aggregate(pipeline);

        res.status(200).json({
            success: true,
            message: "Phone call leads filtered successfully.",
            data: phoneCallLeads,
            pagination: {
                total: await PhoneCallLead.countDocuments(filter),
                page,
                limit
            }
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};