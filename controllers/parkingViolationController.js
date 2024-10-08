const ParkingViolation = require("../models/parkingViolationModel");
const response = require("../services/response");
const mongoose = require('mongoose');

module.exports.parkingViolationReportAdd = async (req, res) => {
    try {
        const { afterTypeChange, clientSiteId, detail, fine, licensePlateNumber, location, parkingViolationTypeId, typeIfOther, userId, vehicleColor, vehicleMake, vehicleModel, vehicleTowed, vin,
            violationNumber, violatorFirstName, violatorLastName
        } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const reportData = new ParkingViolation({
            afterTypeChange,
            clientSiteId,
            detail,
            fine,
            licensePlateNumber,
            location,
            parkingViolationTypeId,
            typeIfOther,
            userId,
            vehicleColor,
            vehicleMake,
            vehicleModel,
            vehicleTowed,
            vin,
            violationNumber,
            violatorFirstName,
            violatorLastName,
            attachments: attachmentsPaths
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Parking Violation Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.parkingViolationReportUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { afterTypeChange, clientSiteId, detail, fine, licensePlateNumber, location, parkingViolationTypeId, typeIfOther, vehicleColor, vehicleMake, vehicleModel, vehicleTowed, vin,
            violationNumber, violatorFirstName, violatorLastName
        } = req.body;

        const attachments = req.files;
        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const existingReport = await ParkingViolation.findById(id);

        if (!existingReport) {
            return res.status(404).json({ success: false, message: "Data not found" });
        }

        let updatedAttachments = existingReport.attachments || [];
        if (attachments.length > 0) {
            updatedAttachments = [...updatedAttachments, ...attachmentsPaths];
        }

        const updateData = {
            afterTypeChange,
            clientSiteId,
            detail,
            fine,
            licensePlateNumber,
            location,
            parkingViolationTypeId,
            typeIfOther,
            vehicleColor,
            vehicleMake,
            vehicleModel,
            vehicleTowed,
            vin,
            violationNumber,
            violatorFirstName,
            violatorLastName,
            attachments: updatedAttachments
        };

        const updatedData = await ParkingViolation.findByIdAndUpdate(id, updateData, { new: true });

        return res.status(200).json({ success: true, message: "Parking Violation Report updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};

module.exports.parkingViolationReportGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await ParkingViolation.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "parkingViolationTypeId",
                select: "typeName"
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
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Parking Violation Report Data Get Successfully.";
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

module.exports.getAllParkingViolationReport = async (req, res) => {
    try {
        const count = await ParkingViolation.countDocuments();
        const getData = await ParkingViolation.find()
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "parkingViolationTypeId",
                select: "typeName"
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
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Parking Violations Reports retrieved successfully.",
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

module.exports.parkingViolationReportDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await ParkingViolation.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Report Deleted Successfully.";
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

        const report = await ParkingViolation.findById(reportId);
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


module.exports.parkingViolationSearch = async (req, res) => {
    try {
        const { parkingViolationTypeId, clientSiteId, licensePlateNumber, licensePlateComparison } = req.body;

        let query = {};

        if (parkingViolationTypeId) {
            query.parkingViolationTypeId = parkingViolationTypeId;
        }

        if (clientSiteId) {
            query.clientSiteId = clientSiteId;
        }

        if (licensePlateNumber && licensePlateComparison) {
            switch (licensePlateComparison) {
                case 'is_equal_to':
                    query.licensePlateNumber = licensePlateNumber;
                    break;
                case 'starts_with':
                    query.licensePlateNumber = new RegExp('^' + licensePlateNumber, 'i');
                    break;
                case 'contain':
                    query.licensePlateNumber = new RegExp(licensePlateNumber, 'i');
                    break;
                default:
                    return res.status(400).json({ message: 'Invalid LicensePlateComparison value' });
            }
        }

        const parkingViolations = await ParkingViolation.find(query);

        res.status(200).json(parkingViolations);
    } catch (error) {
        res.status(500).json({ message: 'Internal Server error', error });
    }
};
