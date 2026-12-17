const QuoteForm = require("../models/quoteFormModel");
const Officer = require("../models/officersModel");
const UserToken = require("../models/fcmTokenModel");
const Notification = require("../models/notificationModel");
const NotificationService = require("../services/notificationService");
const { getQuoteRequestTemplate, sendEmail } = require("../services/emailService");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");

exports.createQuoteForm = async (req, res) => {
    try {
        const formData = req.body;
        const { name, phoneNumber, company, email, location, selectService, guardNeeds, url, notes, reminderTime, reminderDuration, reminderComment, type, startDate, endDate, startTime, endTime } = formData;

        const newQuoteForm = new QuoteForm({
            name,
            phoneNumber,
            company,
            email,
            location,
            selectService,
            guardNeeds,
            url,
            notes,
            reminderTime,
            reminderDuration,
            reminderComment,
            type,
            startDate,
            endDate,
            startTime,
            endTime
        });
        const savedQuoteForm = await newQuoteForm.save();

        const emailHtml = getQuoteRequestTemplate(formData);
        const emailRecipients = type === "job"
            ? ["careers@securitybasegroup.com", "gurleenkaur58881@gmail.com"]
            : ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"];
        const emailSubject = type === "job"
            ? "New Job Request Received"
            : "New Quote Request Received";

        sendEmail(
            emailRecipients,
            emailSubject,
            emailHtml
        ).catch(err => console.error("Email sending failed:", err));

        try {
            const formType = savedQuoteForm.type || type || "quote";
            const isJob = formType === "job";
            const notifyRole = isJob ? "jobAdmin" : "leadAdmin";
            const displayName = name || company || email || "A customer";
            const title = isJob ? "New Job Request Received" : "New Quote Request Received";
            const body = isJob
                ? `${displayName} submitted a new job request.`
                : `${displayName} submitted a new quote request.`;
            const notificationType = isJob ? "job_request" : "quote_request";

            await NotificationService.createNotification({
                title,
                message: body,
                type: notificationType,
                quoteFormId: savedQuoteForm._id,
            });

            const adminUsers = await Officer.find({
                role: { $in: [notifyRole] },
            }).select("_id");

            if (adminUsers.length) {
                const adminIds = adminUsers.map((admin) => admin._id);
                const adminTokens = await UserToken.find({
                    userId: { $in: adminIds },
                });

                const tokensList = [...new Set(adminTokens.map((t) => t.fcmToken).filter(Boolean))];

                if (tokensList.length) {
                    const dataPayload = {
                        type: notificationType,
                        quoteFormId: savedQuoteForm._id.toString(),
                    };
                    const link = isJob
                        ? "https://sbg-job-requests-panel.vercel.app/quote-submissions?id=" + savedQuoteForm._id.toString()
                        : "https://sbg-leads-panel.vercel.app/quote-submissions?id=" + savedQuoteForm._id.toString();

                    await NotificationService.sendToTokens(
                        tokensList,
                        title,
                        body,
                        dataPayload,
                        link,
                    );
                }
            }
        } catch (notifyError) {
            console.error("Admin notification failed:", notifyError);
        }

        res.status(201).json({
            success: true,
            message: "Quote form created successfully.",
            data: savedQuoteForm,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error: error.message,
        });
    }
};

exports.getAllQuoteForms = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;

        const { type, isClosed } = req.query;
        const filter = { isArchived: { $ne: true } };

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

        if (type) {
            filter.type = type;
        }

        const pipeline = [
            {
                $match: filter,
            },
            {
                $sort: {
                    createdAt: -1,
                },
            },
            {
                $lookup: {
                    from: "emailmessages",
                    let: {
                        quoteId: "$_id",
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        {
                                            $eq: ["$contextId", "$$quoteId"],
                                        },
                                    ],
                                },
                            },
                        },
                        {
                            $sort: {
                                createdAt: -1,
                            },
                        },
                        {
                            $limit: 1,
                        },
                        {
                            $project: {
                                direction: 1,
                                createdAt: 1,
                            },
                        },
                    ],
                    as: "lastEmail",
                },
            },

            {
                $addFields: {
                    needsAttention: {
                        $eq: [
                            {
                                $arrayElemAt: [
                                    "$lastEmail.direction",
                                    0,
                                ],
                            },
                            "inbound",
                        ],
                    },



                    lastEmailDirection: {
                        $arrayElemAt: [
                            "$lastEmail.direction",
                            0,
                        ],
                    },

                    lastEmailAt: {
                        $arrayElemAt: [
                            "$lastEmail.createdAt",
                            0,
                        ],
                    },
                },
            },
            {
                $sort: {
                    needsAttention: -1,
                    createdAt: -1,
                },
            },
            {
                $lookup: {
                    from: "followupnames",
                    localField: "followUpBy",
                    foreignField: "_id",
                    as: "followUpBy",
                },
            },
            {
                $unwind: {
                    path: "$followUpBy",
                    preserveNullAndEmptyArrays: true,
                },
            },
        ];
        if (page && limit) {
            pipeline.push(
                {
                    $skip: (page - 1) * limit,
                },
                {
                    $limit: limit,
                }
            );
        }

        const quoteForms = await QuoteForm.aggregate(pipeline);

        const total = await QuoteForm.countDocuments(filter);

        return res.status(200).json({
            success: true,
            message: "Quote forms retrieved successfully.",
            data: quoteForms,
            pagination:
                page && limit
                    ? {
                        total,
                        page,
                        limit,
                        totalPages: Math.ceil(total / limit),
                    }
                    : null,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error: error.message,
        });
    }
};

exports.getQuoteFormById = async (req, res) => {
    try {
        const quoteForm = await QuoteForm.findById(req.params.id)
            .populate("followUpBy", "name");
        if (!quoteForm) {
            return res.status(404).json({
                success: false,
                message: "Quote form not found."
            });
        }
        res.status(200).json({
            success: true,
            message: "Quote form retrieved successfully.",
            data: quoteForm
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

exports.updateQuoteForm = async (req, res) => {
    try {
        const quoteForm = await QuoteForm.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!quoteForm) {
            return res.status(404).json({
                success: false,
                message: "Quote form not found."
            });
        }
        res.status(200).json({
            success: true,
            message: "Quote form updated successfully.",
            data: quoteForm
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

exports.filterQuoteForms = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;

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
                {
                    name: {
                        $regex: name,
                        $options: "i",
                    },
                },
                {
                    email: {
                        $regex: name,
                        $options: "i",
                    },
                },
                {
                    company: {
                        $regex: name,
                        $options: "i",
                    },
                },
            ];
        }

        if (status) {
            filter.status = status;
        }

        if (type) {
            filter.type = type;
        }

        const pipeline = [
            {
                $match: filter,
            },
            {
                $lookup: {
                    from: "emailmessages",
                    let: {
                        quoteId: "$_id",
                    },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $eq: ["$contextId", "$$quoteId"],
                                },
                            },
                        },
                        {
                            $sort: {
                                createdAt: -1,
                            },
                        },
                        {
                            $limit: 1,
                        },
                        {
                            $project: {
                                direction: 1,
                                createdAt: 1,
                            },
                        },
                    ],
                    as: "lastEmail",
                },
            },
            {
                $addFields: {
                    needsAttention: {
                        $eq: [
                            {
                                $arrayElemAt: [
                                    "$lastEmail.direction",
                                    0,
                                ],
                            },
                            "inbound",
                        ],
                    },
                    lastEmailDirection: {
                        $arrayElemAt: [
                            "$lastEmail.direction",
                            0,
                        ],
                    },
                    lastEmailAt: {
                        $arrayElemAt: [
                            "$lastEmail.createdAt",
                            0,
                        ],
                    },
                },
            },
            {
                $sort: {
                    needsAttention: -1,
                    createdAt: -1,
                },
            },
            {
                $lookup: {
                    from: "followupnames",
                    localField: "followUpBy",
                    foreignField: "_id",
                    as: "followUpBy",
                },
            },
            {
                $unwind: {
                    path: "$followUpBy",
                    preserveNullAndEmptyArrays: true,
                },
            },
        ];

        if (page && limit) {
            pipeline.push(
                {
                    $skip: (page - 1) * limit,
                },
                {
                    $limit: limit,
                }
            );
        }

        const quoteForms = await QuoteForm.aggregate(pipeline);

        const total = await QuoteForm.countDocuments(filter);

        return res.status(200).json({
            success: true,
            message: "Quote forms filtered successfully.",
            data: quoteForms,
            pagination:
                page && limit
                    ? {
                        total,
                        page,
                        limit,
                        totalPages: Math.ceil(total / limit),
                    }
                    : null,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error: error.message,
        });
    }
};

exports.deleteQuoteForm = async (req, res) => {
    try {
        const quoteForm = await QuoteForm.findById(req.params.id);

        if (!quoteForm) {
            return res.status(404).json({
                success: false,
                message: "Quote form not found."
            });
        }

        const contextTypes = quoteForm.type === "job"
            ? ["Job", "JobIndividual"]
            : ["Quote", "QuoteIndividual"];
        const deletedEmails = await deleteEmailThreadsByContext(
            quoteForm._id,
            contextTypes
        );
        const deletedNotifications = await Notification.deleteMany({
            quoteFormId: quoteForm._id,
        });
        await QuoteForm.findByIdAndDelete(quoteForm._id);

        return res.status(200).json({
            success: true,
            message: "Quote form and related emails and notifications deleted successfully.",
            data: quoteForm,
            ...deletedEmails,
            deletedNotifications: deletedNotifications.deletedCount,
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

exports.getFollowUpNeededQuotes = async (req, res) => {
    try {
        const quoteForms = await QuoteForm.find({ type: "quote", status: "followUpNeeded" })
            .sort({ createdAt: -1 })
            .populate("followUpBy", "name");

        const count = quoteForms.length;

        res.status(200).json({
            success: true,
            message: "Follow-up needed quote forms retrieved successfully.",
            data: count
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};