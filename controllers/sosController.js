const SOSModel = require("../models/SOSModel");
const Site = require("../models/sitesModel");
const Officer = require("../models/officersModel");
const Client = require("../models/clientModel");
const response = require("../services/response");
const { transporter } = require("../services/emailService");
const mongoose = require("mongoose");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment");

module.exports.sosSend = async (req, res) => {
    try {
        const { userId, adminId, clientSiteId, latitude, longitude  } = req.body;

        const site = await Site.findById(clientSiteId).select('siteName');
        const user = await Officer.findById(userId).select("firstName lastName");

        const reportData = new SOSModel({
            adminId,
            userId,
            clientSiteId,
            latitude,
            longitude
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
            subject: "New SOS Triggered.",
            html: `
                <h3>New SOS Triggered By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
            `
        };
        try {
             transporter.sendMail(mailOptions);
        } catch (emailError) {
        }

        return res.status(201).json({ success: true, message: "SOS send successfully.", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.sosGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await SOSModel.findById(_id)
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
            });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            return res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "SOS Get Successfully.";
            response.data = getData;
            return res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        return res.status(500).json(response);
    }
}

module.exports.getAllSOS = async (req, res) => {
    try {
        const count = await SOSModel.countDocuments();
        const getData = await SOSModel.find()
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
                message: "SOS retrieved successfully.",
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

module.exports.update = async (req,res) => {
    try {
        const {_id } = req.params;
        const { additionalNotes } = req.body;
        
        const updateData = await SOSModel.findByIdAndUpdate(_id,{
            additionalNotes,
            isClosed: true,
            closedDate: new Date()
        }, { new: true });

        if(!updateData){
            return res.status(404).json({
                success: false,
                message: "SOS not found.",
                data: null,
            });
        }else{
            return res.status(200).json({
                success: true,
                message: "SOS closed successfully.",
                data: updateData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
}

module.exports.filterSOSLog = async (req, res) => {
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
                latitude: 1,
                longitude: 1,
                description: 1,
                additionalNotes: 1,
                isClosed: 1,
                closedDate: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const sosLogs = await SOSModel.aggregate(pipeline);

        res.status(200).json(sosLogs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const sosLogs = await SOSModel.find()
        .populate('clientSiteId userId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const logsData = sosLogs.map((sos) => ({
            Date_Entered: moment(sos.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: sos.userId && sos.userId.clientId && sos.userId.clientId.companyName
            ? sos.userId.clientId.companyName
            : 'N/A',
            Site: sos.clientSiteId ? sos.clientSiteId.siteName : 'N/A',
            Officer_Name: sos.userId
            ? `${sos.userId.firstName} ${sos.userId.lastName || ''}`.trim()
            : 'N/A',
            Description: sos.description || 'N/A',
            Latitude: sos.latitude || 'N/A',
            Longitude: sos.longitude || "N/A",
            Closed: sos.isClosed ? 'Yes' : 'No',
        }));
        console.log("logsData", logsData);

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(logsData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "SOS Logs");

        const filePath = path.join(__dirname, "../uploads", `SOS_Logs_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "SOS_Logs.xlsx", (err) => {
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