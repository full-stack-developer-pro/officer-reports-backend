const CheckInOutScan = require("../models/checkInOutScanModel");
const qrCodeSchema = require("../models/siteCheckInOutCodeModel");
const response = require("../services/response");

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

        const reportData = new CheckInOutScan({
            inUserId, 
            clientSiteId,
            inScanDate: new Date().toLocaleString(), 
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
                outScanDate: new Date().toLocaleString(), 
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
