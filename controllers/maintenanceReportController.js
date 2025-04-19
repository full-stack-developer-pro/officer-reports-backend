const MaintenanceReport = require("../models/maintenanceReportModel");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const { transporter } = require("../services/emailService");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment")

module.exports.maintenanceReportAdd = async (req, res) => {
    try {
        const { afterTypeChange, clientSiteId, details, emailClient, maintenanceTypeId, notification, typeIfOther, userId } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const site = await Site.findById(clientSiteId).select('siteName');
        if (!site) {
            return res.status(404).json({
                success: false,
                message: "Client site not found.",
                data: null,
            });
        }

        const user = await Officer.findById(userId).select("firstName lastName");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Officer not found.",
                data: null,
            });
        }

        const reportData = new MaintenanceReport({
            afterTypeChange,
            attachments: attachmentsPaths,
            clientSiteId,
            details,
            emailClient,
            maintenanceTypeId,
            notification,
            typeIfOther,
            userId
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
            subject: "New Maintenance Report",
            html: `
                <h3>New Maintenance Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
                <p>Details: ${details}</p>
                <p>Notification: ${notification}</p>
            `
        };

        // try {
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }

        return res.status(201).json({ success: true, message: "Maintenance Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.maintenanceReportUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { afterTypeChange, clientSiteId, userId, details, emailClient, maintenanceTypeId, notification, typeIfOther, description } = req.body;

        const attachments = req.files;
        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            description: description,
            uploadedDate: new Date().toLocaleString(),
        }));

        const existingReport = await MaintenanceReport.findById(id);

        if (!existingReport) {
            return res.status(404).json({ success: false, message: "Data not found" });
        }

        let updatedAttachments = existingReport.attachments || [];
        if (attachments.length > 0) {
            updatedAttachments = [...updatedAttachments, ...attachmentsPaths];
        }

        const updateData = {
            afterTypeChange,
            attachments: updatedAttachments,
            clientSiteId,
            details,
            emailClient,
            maintenanceTypeId,
            notification,
            typeIfOther,
        };

        const updatedData = await MaintenanceReport.findByIdAndUpdate(id, updateData, { new: true });

        return res.status(200).json({ success: true, message: "Maintenance Report updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};

module.exports.maintenanceReportGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await MaintenanceReport.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "attachments.userId",
                select: "firstName lastName"
            })
            .populate({
                path: "maintenanceTypeId",
                select: "typeName"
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
            response.message = "Maintenance Report Data Get Successfully.";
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

module.exports.getAllMaintenanceReport = async (req, res) => {
    try {
        const count = await MaintenanceReport.countDocuments();
        const getData = await MaintenanceReport.find()
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "maintenanceTypeId",
                select: "typeName"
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
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Maintenance Reports retrieved successfully.",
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

module.exports.maintenanceReportDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await MaintenanceReport.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Maintenance Report Deleted Successfully.";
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

        const report = await MaintenanceReport.findById(reportId);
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

module.exports.filterMaintenanceReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, maintenanceTypeId, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (maintenanceTypeId) {
            matchStage.maintenanceTypeId = new mongoose.Types.ObjectId(maintenanceTypeId);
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
            $lookup: {
                from: 'types',
                localField: 'maintenanceTypeId',
                foreignField: '_id',
                as: 'typeDetails'
            }
        });
        pipeline.push({
            $unwind: {
                path: '$typeDetails',
                preserveNullAndEmptyArrays: true
            }
        });
        pipeline.push({
            $project: {
                _id: 1,
                attachments: 1,
                details: 1,
                emailClient: 1,
                notification: 1,
                typeIfOther: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'typeDetails.typeName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const maintenanceReports = await MaintenanceReport.aggregate(pipeline);

        res.status(200).json(maintenanceReports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const maintenanceReports = await MaintenanceReport.find()
        .populate('clientSiteId userId maintenanceTypeId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const maintenanceData = maintenanceReports.map((maintenance) => ({
            ID: maintenance._id.toString(),
            Date_Entered: moment(maintenance.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: maintenance.userId && maintenance.userId.clientId && maintenance.userId.clientId.companyName
            ? maintenance.userId.clientId.companyName
            : 'N/A',
            Site: maintenance.clientSiteId ? maintenance.clientSiteId.siteName : 'N/A',
            Officer_Name: maintenance.userId
            ? `${maintenance.userId.firstName} ${maintenance.userId.lastName || ''}`.trim()
            : 'N/A',
            Maintenance_Type:  maintenance.maintenanceTypeId ? maintenance.maintenanceTypeId.typeName : 'N/A',
            Other_Type: maintenance.typeIfOther || 'N/A',
            Details: maintenance.details || 'N/A',
            Notification: maintenance.notification || "N/A",
            Email_Client: maintenance.emailClient ? 'Yes' : 'No',
        }));
        console.log(maintenanceData)

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(maintenanceData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Maintenance Report");

        const filePath = path.join(__dirname, "../uploads", `Maintenance_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Maintenance_Report.xlsx", (err) => {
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