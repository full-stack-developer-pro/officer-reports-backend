const DailyActivityReport = require("../models/dailyActivityReportModel");
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const { sendEmail, transporter } = require("../services/emailService");
const response = require("../services/response");
const mongoose = require('mongoose');
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment")

module.exports.addDailyActivityReport = async (req, res) => {
    try {
        const { additionalNotes, userId, postItemsReceived, postShift, relievingOfficerFirstName, relievingOfficerLastName, specialInstructions, observations, clientSiteId } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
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
            userId,
        });

        const savedData = await addData.save();

        const populatedData = await DailyActivityReport.findById(savedData._id).populate({
            path: "observations",
            select: "comments",
        });

        const observationComments = populatedData.observations
            .map((obs) => obs.comments)
            .join(", ") || "No observations provided.";


        const clientSite = await Site.findById(clientSiteId);
        if (!clientSite) {
            return res.status(404).json({
                success: false,
                message: "Client site not found.",
                data: null,
            });
        }

        const client = await Client.findById(clientSite.clientId).populate("adminId");;

        const clientEmail = client.emailAddress;
        const adminEmail = client.adminId.emailAddress;

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: [clientEmail, adminEmail],  //clientEmail,
            subject: "New Daily Activity Report",
            html: `
                <h3>New Daily Activity Report Added By ${user.firstName}</h3>
                 <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Additional Notes: ${additionalNotes}</p>
                <p>Post Items Received: ${postItemsReceived}</p>
                <p>Post Shift: ${postShift}</p>
                <p>Special Instructions: ${specialInstructions}</p>
                <p>Observations: ${observationComments}</p>
                <p>Relieving Officer: ${relievingOfficerFirstName} ${relievingOfficerLastName}</p>
            `
        };

        // try { 
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }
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
                path: file.path,
                url: `/uploads/${file.filename}`,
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
                path: "observations",
                select: "observationTypeId comments observationDateDisplay",
                populate: {
                    path: "observationTypeId",
                    select: "typeName"
                }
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
        const count = await DailyActivityReport.countDocuments();
        const getData = await DailyActivityReport.find()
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
                path: "observations",
                select: "observationTypeId comments observationDateDisplay",
                populate: {
                    path: "observationTypeId",
                    select: "typeName"
                }
            });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Daily Activity Report retrieved successfully.",
                data: getData,
                count: count
            });
        }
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
        const { clientId, clientSiteId, userId, fromDate, toDate, observationTypeId, comments  } = req.body;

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

        pipeline.push({
            $lookup: {
                from: 'observations',
                localField: 'observations',
                foreignField: '_id',
                as: 'observationDetails'
            }
        });

        if (observationTypeId) {
            pipeline.push({
                $match: {
                    'observationDetails.observationTypeId': new mongoose.Types.ObjectId(observationTypeId)
                }
            });
        }
        if (comments) {
            pipeline.push({
                $match: {
                    'observationDetails.comments': { $regex: comments, $options: 'i' }
                }
            });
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

module.exports.downloadFile = async (req, res) => {
    try {
        const dailyActivityReports = await DailyActivityReport.find()
        .populate('clientSiteId userId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const DARData = dailyActivityReports.map((activity) => ({
            Date_Entered: moment(activity.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: activity.userId && activity.userId.clientId && activity.userId.clientId.companyName
            ? activity.userId.clientId.companyName
            : 'N/A',
            Site: activity.clientSiteId ? activity.clientSiteId.siteName : 'N/A',
            Officer_Name: activity.userId
            ? `${activity.userId.firstName} ${activity.userId.lastName || ''}`.trim()
            : 'N/A',
            Shift: activity.postShift || 'N/A',
            Special_Instructions: activity.specialInstructions || 'N/A',
            Post_Items_Received: activity.postItemsReceived || 'N/A',
            Additional_Notes: activity.additionalNotes || "N/A",
            Relieving_Officer_FirstName: activity.relievingOfficerFirstName || "N/A",
            Relieving_Officer_LastName: activity.relievingOfficerLastName || "N/A",
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(DARData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Daily Activity Report");

        const filePath = path.join(__dirname, "../uploads", `Daily_Activity_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Daily_Activity_Report.xlsx", (err) => {
            if (err) {
                res.status(500).send("Error downloading the file.");
            } else {
                fs.unlinkSync(filePath);
            }
        });
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};