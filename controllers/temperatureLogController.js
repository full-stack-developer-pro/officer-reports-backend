const TemperatureLog = require("../models/temperatureLogModel");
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

module.exports.temperatureLogCreate = async (req, res) => {
    try {
        const { equipmentTypeId, equipmentId, equipmentTypeName, adminId, clientId, userId, clientSiteId, temperature,
            userName, officerFullName, siteName, clientName, fuelLevel, humidity, CO2Level } = req.body;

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
                message: "User not found.",
                data: null,
            });
        }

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
        // try {
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }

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

module.exports.filterTemperatureReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, equipmentTypeId, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        } 

        if (equipmentTypeId) {
            matchStage.equipmentTypeId = new mongoose.Types.ObjectId(equipmentTypeId);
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
                localField: 'equipmentTypeId',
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
                postShift: 1,
                attachments: 1,
                typeIfOther: 1,
                equipmentId: 1,
                temperature: 1,
                officerFullName: 1,
                timeZoneId: 1,
                timeZoneName: 1,
                timeZoneDisplayName: 1,
                siteHIPAACompliance: 1,
                fuelLevel: 1,
                humidity: 1,
                CO2Level: 1,
                afterTypeChange: 1,
                isRead: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'typeDetails.typeName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const temperatureReports = await TemperatureLog.aggregate(pipeline);

        res.status(200).json(temperatureReports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const temperatureReports = await TemperatureLog.find()
        .populate('clientSiteId userId equipmentTypeId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const temperatureData = temperatureReports.map((temperature) => ({
            Date_Entered: moment(temperature.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: temperature.userId && temperature.userId.clientId && temperature.userId.clientId.companyName
            ? temperature.userId.clientId.companyName
            : 'N/A',
            Site: temperature.clientSiteId ? temperature.clientSiteId.siteName : 'N/A',
            Officer: temperature.userId
            ? `${temperature.userId.firstName} ${temperature.userId.lastName || ''}`.trim()
            : 'N/A',
            Equipment_Type: temperature.equipmentTypeId ? temperature.equipmentTypeId.typeName : 'N/A',
            Equipment_Id: temperature.equipmentId || 'N/A',
            Temperature: temperature.temperature || 'N/A',
            Humididy: temperature.humidity || 'N/A',
            Fuel_Level: temperature.fuelLevel || 'N/A',
            Other_Type: temperature.typeIfOther || 'N/A',
            CO2_Level: temperature.CO2Level || 'N/A',
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(temperatureData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Temperature Report");

        const filePath = path.join(__dirname, "../uploads", `Temperature_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Temperature_Report.xlsx", (err) => {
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