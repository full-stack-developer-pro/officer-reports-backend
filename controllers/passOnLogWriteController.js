const PassOnLog = require("../models/passOnLogWriteModel");
const response = require("../services/response");
const mongoose = require('mongoose');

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
            return res.status(404).json({
                success: false,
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
            return res.status(404).json({
                success: false,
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
