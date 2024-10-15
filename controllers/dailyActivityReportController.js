const DailyActivityReport = require("../models/dailyActivityReportModel");
const { sendEmail } = require("../services/emailService");
const response = require("../services/response");
const mongoose = require('mongoose');

module.exports.addDailyActivityReport = async (req, res) => {
    try {
        const { additionalNotes, userId, postItemsReceived, postShift, relievingOfficerFirstName, relievingOfficerLastName, specialInstructions, observations, clientSiteId } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate:  new Date().toLocaleString(),
        }));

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

        return res.status(201).json({
            success: true,
            message: "Daily Activity Report added successfully.",
            data: savedData,
        });
    } catch (error) {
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
                uploadedDate:  new Date().toLocaleString(),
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

//for filter

// ClientId
// : 
// 27598
// ClientSiteId
// : 
// 36830
// FromDate
// : 
// "2024-07-31T18:30:00.000Z"
// MaxRows
// : 
// 2000
// ObservationTypeId
// : 
// 116320
// Officerid
// : 
// 169962
// SearchString
// : 
// null
// ToDate
// : 
//"2024-10-15T18:30:00.000Z"