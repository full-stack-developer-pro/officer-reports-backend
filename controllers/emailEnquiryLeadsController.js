const EmailEnquiryLead = require("../models/emailEnquiryLeadsModel");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");
const { deleteNotificationsByContext } = require("../services/notificationCleanupService");

exports.createEmailEnquiryLead = async (req, res) => {
    try {
        const emailEnquiryLead = new EmailEnquiryLead(req.body);

        await emailEnquiryLead.save();

        res.status(201).json({
            success: true,
            message: "Email enquiry lead created successfully.",
            data: emailEnquiryLead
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

exports.getEmailEnquiryLeads = async (req, res) => {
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

        const emailEnquiryLeads = await EmailEnquiryLead.aggregate(pipeline);
        const total = await EmailEnquiryLead.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Email enquiry leads retrieved successfully.",
            data: emailEnquiryLeads,
            pagination: page && limit ? { total, page, limit, totalPages: Math.ceil(total / limit) } : null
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

exports.getEmailEnquiryLeadById = async (req, res) => {
    try {
        const { id } = req.params;
        const emailEnquiryLead = await EmailEnquiryLead.findById(id)
            .populate("followUpBy", "name");

        if (!emailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Email enquiry lead retrieved successfully.",
            data: emailEnquiryLead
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

exports.updateEmailEnquiryLead = async (req, res) => {
    try {
        const emailEnquiryLead = await EmailEnquiryLead.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!emailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }
        res.status(200).json({
            success: true,
            message: "Email enquiry lead updated successfully.",
            data: emailEnquiryLead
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

exports.deleteEmailEnquiryLead = async (req, res) => {
    try {
        const emailEnquiryLead = await EmailEnquiryLead.findById(req.params.id);

        if (!emailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }

        const [deletedEmails, deletedNotifications] = await Promise.all([
            deleteEmailThreadsByContext(emailEnquiryLead._id, ["EmailEnquiry"]),
            deleteNotificationsByContext(emailEnquiryLead._id, "EmailEnquiry"),
        ]);
        const deletedEmailEnquiryLead = await EmailEnquiryLead.findByIdAndDelete(
            emailEnquiryLead._id
        );

        if (!deletedEmailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Email enquiry lead deleted successfully.",
            data: deletedEmailEnquiryLead,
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

exports.filterEmailEnquiryLeads = async (req, res) => {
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
                { senderEmail: { $regex: name, $options: "i" } },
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

        const emailEnquiryLeads = await EmailEnquiryLead.aggregate(pipeline);

        res.status(200).json({
            success: true,
            message: "Email enquiry leads filtered successfully.",
            data: emailEnquiryLeads,
            pagination: {
                total: await EmailEnquiryLead.countDocuments(filter),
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