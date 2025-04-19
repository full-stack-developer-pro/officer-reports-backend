const PassOnLog = require("../models/passOnLogWriteModel");
const { transporter } = require("../services/emailService");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment")

module.exports.passOnLogCreate = async (req, res) => {
    try {
        const { postShift, userId, description, clientSiteId, note, userName, officerFullName, siteName, clientName, adminId, clientId,
        } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            description: description,
            uploadedDate:  new Date().toLocaleString(),
        }));

        const site = await Site.findById(clientSiteId).select('siteName');
        if (!site) {
            return res.status(404).json({
                success: false,
                message: "Site not found.",
                data: null,
            });
        }
        const user = await Officer.findById(userId).select("firstName lastName");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
                data: null,
            });
        }

        const reportData = new PassOnLog({
            postShift,
            userId,
            clientSiteId,
            note,
            userName,
            officerFullName,
            siteName,
            clientName,
            adminId,
            clientId,
            attachments: attachmentsPaths
        });

        const savedData = await reportData.save();

        const clientSite = await Site.findById(clientSiteId);
        if (!clientSite) {
            return res.status(404).json({
                success: false,
                message: "Client site not found.",
                data: null,
            });
        }

        const client = await Client.findById(clientSite.clientId).populate("adminId");

        const clientEmail = client.emailAddress;
        const adminEmail = client.adminId.emailAddress;

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: [clientEmail, adminEmail],
            subject: "New Pass On Log Entry Report.",
            html: `
                <h3>New Pass On Log Entry Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
                <p>PostShift: ${postShift}</p>
                <p>Notes: ${note}</p>
            `
        };
        // try {
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }

        return res.status(201).json({ success: true, message: "Pass On Log Create successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.passLogGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await PassOnLog.findById(_id)
        .populate({
            path: "userId",
            select: "firstName"
        })
        .populate({
            path: "attachments.userId",
            select: "firstName"
        })
        .populate({
            path: "clientSiteId",
            select: "siteName clientId",
            populate: {
                path: "clientId",
                select: "companyName"
            }
        });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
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

module.exports.getAllPassLog = async (req, res) => {
    try {
        const getData = await PassOnLog.find()
        .populate({
            path: "userId",
            select: "firstName"
        })
        .populate({
            path: "attachments.userId",
            select: "firstName"
        })
        .populate({
            path: "clientSiteId",
            select: "siteName clientId",
            populate: {
                path: "clientId",
                select: "companyName"
            }
        });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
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

module.exports.getAllPassLogByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const getData = await PassOnLog.find({ userId: userId })
        .populate({
            path: "userId",
            select: "firstName"
        })
        .populate({
            path: "attachments.userId",
            select: "firstName"
        })
        .populate({
            path: "clientSiteId",
            select: "siteName clientId",
            populate: {
                path: "clientId",
                select: "companyName"
            }
        });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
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


module.exports.passOnLogUpdate = async (req, res) => {
    try {
        const { isRead, userId, description } = req.body;
        const { _id } = req.params;
        const attachments = req.files;

        let newAttachments = [];
        if (attachments && attachments.length > 0) {
            newAttachments = attachments.map((image) => ({
                _id: new mongoose.Types.ObjectId(),
                path: image.path,
                url: `/uploads/${image.filename}`,
                userId: userId,
                description: description,
                uploadedDate: new Date().toLocaleString(),
            }));
        }

        const updatedLog = await PassOnLog.findByIdAndUpdate(
            _id,
            {
                $set: { isRead: isRead }, 
                $push: { attachments: { $each: newAttachments } }, 
            },
            { new: true } 
        );

        if (!updatedLog) {
            return res.status(404).json({ success: false, message: 'Pass On Log not found', data: null });
        }

        return res.status(200).json({ success: true, message: 'Pass On Log updated successfully', data: updatedLog });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.passLogDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await PassOnLog.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Deleted Successfully.";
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

        const report = await PassOnLog.findById(reportId);
        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Report not found',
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

module.exports.filterPassOnLogReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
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
                afterTypeChange: 1,
                attachments: 1,
                postShift: 1,
                note: 1,
                userName: 1,
                isDeleted: 1,
                deletedDate: 1,
                officerFullName: 1,
                isRead: 1,
                siteHIPAACompliance: 1,
                browserLanguage: 1,
                timeZoneId: 1,
                timeZoneName: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                createdAt: 1,
                updatedAt: 1
            } 
        });

        const passOnLogReports = await PassOnLog.aggregate(pipeline);

        res.status(200).json(passOnLogReports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const passOnLogReports = await PassOnLog.find()
        .populate('clientSiteId userId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const passOnLogData = passOnLogReports.map((passOnLog) => ({
            ID: passOnLog._id.toString(),
            Date_Entered: moment(passOnLog.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: passOnLog.userId && passOnLog.userId.clientId && passOnLog.userId.clientId.companyName
            ? passOnLog.userId.clientId.companyName
            : 'N/A',
            Site: passOnLog.clientSiteId ? passOnLog.clientSiteId.siteName : 'N/A',
            Entered_By: passOnLog.userId
            ? `${passOnLog.userId.firstName} ${passOnLog.userId.lastName || ''}`.trim()
            : 'N/A',
            Shift: passOnLog.postShift || 'N/A',
            Note: passOnLog.note || 'N/A',
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(passOnLogData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Pass On Log Report");

        const filePath = path.join(__dirname, "../uploads", `PassOnLog_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "PassOnLog_Report.xlsx", (err) => {
            if (err) {
                res.status(500).send("Error downloading the file.");
            } else {
                fs.unlinkSync(filePath);
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};