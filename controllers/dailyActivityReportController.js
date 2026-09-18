const DailyActivityReport = require("../models/dailyActivityReportModel");
const Site = require("../models/sitesModel");
const Officer = require("../models/officersModel");
const NotificationService = require("../services/notificationService");
const { sendEmail } = require("../services/emailService");
const response = require("../services/response");
const mongoose = require('mongoose');

module.exports.addDailyActivityReport = async (req, res) => {
    try {
        const { additionalNotes, userId, postItemsReceived, postShift, relievingOfficerFirstName, relievingOfficerLastName, specialInstructions, observations, clientSiteId } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path || image.secure_url || image.url || "",
            url: image.secure_url || image.url || image.path || `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const user = await Officer.findById(userId).select("firstName lastName");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Officer not found.",
                data: null,
            });
        }

        const addData = new DailyActivityReport({
            additionalNotes,
            postItemsReceived,
            postShift,
            relievingOfficerFirstName,
            relievingOfficerLastName,
            specialInstructions,
            observations,
            clientSiteId,
            attachments: attachmentsPaths,
            userId
        });

        const savedData = await addData.save();

        const clientSite = await Site.findById(clientSiteId);
        if (!clientSite) {
            return res.status(404).json({
                success: false,
                message: "Client site not found.",
                data: null,
            });
        }

        try {
            const title = `New Daily Activity Report - ${user.firstName} ${user.lastName}`;
            const body = `${user.firstName} ${user.lastName} submitted a new daily activity report for ${clientSite.siteName}`;

            await NotificationService.createNotification({
                title,
                message: body,
                type: "daily_activity_report",
                officerId: userId,
                siteId: clientSiteId,
            });

            const adminUsers = await Officer.find({
                role: { $in: ["admin", "superadmin"] },
            }).select("_id");

            if (adminUsers.length) {
                const adminIds = adminUsers.map((admin) => admin._id);
                const dataPayload = {
                    type: "daily_activity_report",
                    reportId: savedData._id.toString(),
                    clientSiteId: clientSiteId.toString(),
                    officerId: userId.toString(),
                    timestamp: savedData.createdAt.toISOString(),
                };
                const link = `https://officer-apps.vercel.app/daily-activity-reports`;

                await NotificationService.sendToMultipleUsers(
                    adminIds,
                    title,
                    body,
                    dataPayload,
                    link,
                );
            }
        } catch (notificationError) {
            console.error("Daily activity report notification error:", notificationError.message);
        }

        return res.status(201).json({
            success: true,
            message: "Daily Activity Report added successfully.",
            data: savedData,
        });
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.updateDailyActivityReport = async (req, res) => {
    try {
        const { _id } = req.params;
        const { additionalNotes, userId, postItemsReceived, postShift, relievingOfficerFirstName, relievingOfficerLastName, specialInstructions, observations, clientSiteId, description } = req.body;
        const attachments = req.files;

        const existingData = await DailyActivityReport.findById(_id);
        if (!existingData) {
            return res.status(404).json({
                success: false,
                message: "Daily Activity Report not found",
                data: null
            });
        }

        existingData.additionalNotes = additionalNotes || existingData.additionalNotes;
        existingData.postItemsReceived = postItemsReceived || existingData.postItemsReceived;
        existingData.postShift = postShift || existingData.postShift;
        existingData.relievingOfficerFirstName = relievingOfficerFirstName || existingData.relievingOfficerFirstName;
        existingData.relievingOfficerLastName = relievingOfficerLastName || existingData.relievingOfficerLastName;
        existingData.specialInstructions = specialInstructions || existingData.specialInstructions;
        existingData.observations = observations || existingData.observations;
        existingData.clientSiteId = clientSiteId || existingData.clientSiteId;

        if (attachments && attachments.length > 0) {
            const attachmentsPaths = attachments.map((file) => ({
                _id: new mongoose.Types.ObjectId(),
                path: file.path || file.secure_url || file.url || "",
                url: file.secure_url || file.url || file.path || `/uploads/${file.filename}`,
                description: description,
                userId: userId,
                uploadedDate: new Date().toLocaleString(),
            }));
            existingData.attachments = [...existingData.attachments, ...attachmentsPaths];
        }

        await existingData.save();

        response.success = true;
        response.message = 'daily activity report updated successfully';
        response.data = existingData;

        res.status(200).json(response);
    } catch (error) {
        console.error(error);

        response.success = false;
        response.message = 'Internal Server Error';
        response.data = null;
        res.status(500).json(response);
    }
};

module.exports.dailyActivityReportGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await DailyActivityReport.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "attachments.userId",
                select: "firstName lastName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            })
            .populate({
                path: "observations.observationTypeId",
                select: "typeName"
            });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Daily Activity Report Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllDailyActivityReports = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page, 10) : null;
        const limit = req.query.limit ? parseInt(req.query.limit, 10) : null;
        const hasPagination = Number.isInteger(page) && Number.isInteger(limit) && page > 0 && limit > 0;

        const baseQuery = DailyActivityReport.find()
            .sort({ createdAt: -1 })
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            })
            .populate({
                path: "observations.observationTypeId",
                select: "typeName"
            });

        const getDataQuery = hasPagination ? baseQuery.skip((page - 1) * limit).limit(limit) : baseQuery;

        const [getData, totalRecords] = await Promise.all([
            getDataQuery.exec(),
            DailyActivityReport.countDocuments()
        ]);

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: [],
                totalRecords,
                ...(hasPagination ? { page, limit, totalPages: Math.ceil(totalRecords / limit) } : {})
            });
        }

        return res.status(200).json({
            success: true,
            message: "Daily Activity Report retrieved successfully.",
            data: getData,
            totalRecords,
            ...(hasPagination ? { page, limit, totalPages: Math.ceil(totalRecords / limit) } : {})
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.dailyActivityReportDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await DailyActivityReport.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Daily Activity Report Deleted Successfully.";
            response.data = Data;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.removeAttachment = async (req, res) => {
    try {
        const { reportId, attachmentId } = req.params;

        const report = await DailyActivityReport.findById(reportId);
        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Daily Activity Report not found',
            });
        }

        const attachmentIndex = report.attachments.findIndex(
            (attachment) => attachment._id.toString() === attachmentId
        );

        if (attachmentIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Attachment not found',
            });
        }

        report.attachments.splice(attachmentIndex, 1);

        await report.save();

        return res.status(200).json({
            success: true,
            message: 'Attachment removed successfully',
            data: report,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
        });
    }
};

module.exports.sendReportEmail = async (req, res) => {
    try {
        const { reportId } = req.params;

        const report = await DailyActivityReport.findById(reportId).populate('userId', 'emailAddress');

        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Daily Activity Report not found',
            });
        }

        const userEmail = report.userId.emailAddress;

        if (!userEmail) {
            return res.status(404).json({
                success: false,
                message: 'User email not found',
            });
        }

        const subject = `Daily Activity Report`;
        const text = `Dear User, \n\nTest Email For Your Daily Activity Report. \nThanks`;

        await sendEmail(userEmail, subject, text);

        return res.status(200).json({
            success: true,
            message: 'Email sent successfully.',
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
        });
    }
};

module.exports.filterDailyActivityReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, userId, fromDate, toDate, observationTypeId, comments } = req.body;

        let pipeline = [];

        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (userId) {
            matchStage.userId = new mongoose.Types.ObjectId(userId);
        }

        if (fromDate && toDate) {
            matchStage.createdAt = {
                $gte: new Date(new Date(fromDate).setHours(23, 59, 59, 999)),
                $lte: new Date(new Date(toDate).setHours(23, 59, 59, 999)),
            };
        } else if (fromDate) {
            matchStage.createdAt = { $gte: new Date(fromDate) };
        } else if (toDate) {
            matchStage.createdAt = { $lte: new Date(toDate) };
        }

        pipeline.push({ $match: matchStage });

        pipeline.push({
            $lookup: {
                from: 'sites',
                localField: 'clientSiteId',
                foreignField: '_id',
                as: 'siteDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$siteDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'clients',
                localField: 'siteDetails.clientId',
                foreignField: '_id',
                as: 'clientDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$clientDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        if (clientId) {
            pipeline.push({
                $match: { 'siteDetails.clientId': new mongoose.Types.ObjectId(clientId) }
            });
        }

        if (observationTypeId || comments) {
            const observationFilters = {};
            if (observationTypeId) {
                observationFilters["observations.observationTypeId"] = new mongoose.Types.ObjectId(observationTypeId);
            }
            if (comments) {
                observationFilters["observations.comment"] = { $regex: comments, $options: "i" };
            }
            pipeline.push({ $match: observationFilters });
        }
        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'userId',
                foreignField: '_id',
                as: 'officerDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$officerDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $project: {
                _id: 1,
                additionalNotes: 1,
                postItemsReceived: 1,
                postShift: 1,
                relievingOfficerFirstName: 1,
                relievingOfficerLastName: 1,
                specialInstructions: 1,
                observations: 1,
                isApproved: 1,
                visibleToClientSite: 1,
                attachments: 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'siteDetails.siteName': 1,
                'siteDetails.clientId': 1,
                'clientDetails.companyName': 1,
                'observationDetails.comments': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const reports = await DailyActivityReport.aggregate(pipeline);

        res.status(200).json(reports);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal Server error' });
    }
}