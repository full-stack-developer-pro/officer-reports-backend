const CheckInOutScan = require("../models/checkInOutScanModel");
const qrCodeSchema = require("../models/siteCheckInOutCodeModel");
const response = require("../services/response");
const mongoose = require("mongoose");
const moment = require('moment-timezone');
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");

module.exports.checkInScan = async (req, res) => {
    try {
        const { inUserId, clientSiteId, isSync, syncDate, qrCodeId, adminId, timeZone } = req.body;

        const codeData = await qrCodeSchema.findOne({ _id: qrCodeId });

        if (!codeData) {
            return res.status(404).json({
                success: false,
                message: "QR Code you scanned was not found.",
                data: null
            });
        }

        const inScanDate = moment.tz(timeZone).toISOString(); 

        const reportData = new CheckInOutScan({
            inUserId, 
            clientSiteId,
            inScanDate, 
            isSync, 
            syncDate, 
            qrCodeId,
            adminId, 
            timeZone
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Check In Successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.checkOutScan = async (req, res) => {
    try {
        const { outUserId, qrCodeId } = req.body;
   
        const checkInData = await CheckInOutScan.findOne({ qrCodeId: qrCodeId });

        if (!checkInData || !checkInData.length === 0) {
            response.success = false;
            response.message = "You are not signed in. Please sign in first.";
            return res.status(400).json(response);
        }

        const reportData = await CheckInOutScan.findOneAndUpdate(
            { qrCodeId: qrCodeId }, 
            {
                outUserId, 
                outScanDate: new Date(), 
            },
            { new: true }
        );

        if (!reportData) {
            return res.status(400).json({ success: false, message: "Failed to check out.", data: null });
        }

        return res.status(201).json({ success: true, message: "Checked out successfully", data: reportData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.getAllCheckInOut = async (req, res) => {
    try {
        const getData = await CheckInOutScan.find()
        .populate({
            path: "inUserId",
            select: "firstName lastName"
        })
        .populate({
            path: "outUserId",
            select: "firstName lastName"
        })
        .populate({
            path: "qrCodeId",
            select: "codeName"
        })
        .populate({
            path: "adminId",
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

module.exports.filterCheckInOut = async (req, res) => {
    try {
        const { clientId, clientSiteId, qrCodeId, inDateFrom, inDateTo } = req.body;

        let pipeline = [];
        let matchStage = {};
        
        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (qrCodeId) {
            matchStage.qrCodeId = new mongoose.Types.ObjectId(qrCodeId);
        }

        if (inDateFrom && inDateTo) {
            matchStage.inScanDate = {
                $gte: new Date(inDateFrom),
                $lte: new Date(inDateTo)
            };
        } else if (inDateFrom) {
            matchStage.inScanDate = { $gte: new Date(inDateFrom) };
        } else if (inDateTo) {
            matchStage.inScanDate = { $lte: new Date(inDateTo) };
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
                localField: 'inUserId',
                foreignField: '_id',
                as: 'scannedInDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$scannedInDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'outUserId',
                foreignField: '_id',
                as: 'scannedOutDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$scannedOutDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'qrcodes',
                localField: 'qrCodeId',
                foreignField: '_id',
                as: 'codeDetails'
            }
        });
        pipeline.push({
            $unwind: {
                path: '$codeDetails',
                preserveNullAndEmptyArrays: true
            }
        });
        pipeline.push({
            $project: {
                _id: 1,
                inScanDate: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'scannedInDetails.firstName': 1,
                'scannedInDetails.lastName': 1,
                'scannedOutDetails.firstName': 1,
                'scannedOutDetails.lastName': 1,
                'codeDetails.codeName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const checkInOutReports = await CheckInOutScan.aggregate(pipeline);

        const reportsCount = checkInOutReports.length;

        res.status(200).json({checkInOutReports, reportsCount});
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const checkInOutScanReports = await CheckInOutScan.find()
        .populate('clientSiteId inUserId outUserId qrCodeId') 
        .populate({
            path: 'inUserId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const checkInOutScanData = checkInOutScanReports.map((scan) => ({
            Client: scan.inUserId && scan.inUserId.clientId && scan.inUserId.clientId.companyName
            ? scan.inUserId.clientId.companyName
            : 'N/A',
            Site: scan.clientSiteId ? scan.clientSiteId.siteName : 'N/A',
            Scanned_In_By: scan.inUserId
            ? `${scan.inUserId.firstName} ${scan.inUserId.lastName || ''}`.trim()
            : 'N/A',
            Scanned_Out_By: scan.outUserId
            ? `${scan.outUserId.firstName} ${scan.outUserId.lastName || ''}`.trim()
            : 'N/A',
            In_Date:  moment(scan.inScanDate).format("DD/MM/YYYY HH:mm:ss") || 'N/A',
            Out_Date: moment(scan.outScanDate).format("DD/MM/YYYY HH:mm:ss") || 'N/A',
            Code_Name: scan.qrCodeId ? scan.qrCodeId.codeName : 'N/A',
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(checkInOutScanData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Check In Out Logs");

        const filePath = path.join(__dirname, "../uploads", `Check_In_Out_Logs_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Check_In_Out_logs.xlsx", (err) => {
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