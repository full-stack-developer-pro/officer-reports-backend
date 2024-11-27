const TemperatureLog = require("../models/temperatureLogModel");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const { transporter } = require("../services/emailService");

module.exports.temperatureLogCreate = async (req, res) => {
    try {
        const { equipmentTypeId, equipmentId, equipmentTypeName, adminId, clientId, userId, clientSiteId, temperature,
            userName, officerFullName, siteName, clientName, fuelLevel, humidity, CO2Level } = req.body;

        const site = await Site.findById(clientSiteId).select('siteName');
        const user = await Officer.findById(userId).select("firstName lastName");

        const reportData = new TemperatureLog({
            equipmentTypeId,
            equipmentId,
            equipmentTypeName,
            adminId,
            clientId,
            userId,
            clientSiteId,
            temperature,
            userName,
            officerFullName,
            siteName,
            clientName,
            fuelLevel,
            humidity,
            CO2Level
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
            subject: "New Temperature Log Entry Report.",
            html: `
                <h3>New Temperature Entry Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
                <p>Temperature: ${temperature}</p>
            `
        };
        try {
            await transporter.sendMail(mailOptions);
        } catch (emailError) {
        }

        return res.status(201).json({ success: true, message: "temperature log added successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.temperatureLogGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await TemperatureLog.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "attachments.adminId",
                select: "firstName lastName"
            })
            .populate({
                path: "equipmentTypeId",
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

module.exports.getAllTemperatureLog = async (req, res) => {
    try {
        const count = await TemperatureLog.countDocuments();
        const getData = await TemperatureLog.find()
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "equipmentTypeId",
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
                message: "Data retrieved successfully.",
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

module.exports.temperatureLogDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await TemperatureLog.findByIdAndDelete(_id);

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

module.exports.updateAttachments = async (req, res) => {
    try {
        const { id } = req.params;
        const attachments = req.files;
        const { description, adminId } = req.body;

        if (!attachments || attachments.length === 0) {
            return res.status(400).json({ success: false, message: "No attachments provided", data: null });
        }
        const attachmentsPaths = attachments.map((file) => ({
            _id: new mongoose.Types.ObjectId(),
            path: file.path,
            url: `/uploads/${file.filename}`,
            description: description,
            adminId: adminId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const existingLog = await TemperatureLog.findById(id);

        if (!existingLog) {
            return res.status(404).json({ success: false, message: "Temperature log not found", data: null });
        }

        let updatedAttachments = existingLog.attachments || [];
        updatedAttachments = [...updatedAttachments, ...attachmentsPaths];

        const updatedLog = await TemperatureLog.findByIdAndUpdate(
            id,
            { attachments: updatedAttachments },
            { new: true }
        );

        return res.status(200).json({ success: true, message: "Attachments added successfully", data: updatedLog });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.removeAttachment = async (req, res) => {
    try {
        const { reportId, attachmentId } = req.params;

        const report = await TemperatureLog.findById(reportId);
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