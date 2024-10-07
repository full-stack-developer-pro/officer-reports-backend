const FieldInspection = require("../models/fieldInspectionModel");
const response = require("../services/response");
const mongoose = require('mongoose');

module.exports.fieldInspectionAdd = async (req, res) => {
    try {
        const { entityId, additionalComments, adminQuestions, adminQuestionDetail, alert, alertDetail, clientSiteId, createdAccuracyFeet, createdDistanceFromSiteFeet, createdHasLocationInfo, createdLatitude,
            createdLongitude, DARCompleted, DARCompletedDetail, deviceInfo, deviceType, distracted, distractedDetail, inspectedOfficer, knowPostOrders, knowPostOrdersDetail, meetClient, meetClientDetail,
            openedAccuracyFeet, openedDateUtc, openedDistanceFromSiteFeet, openedHasLocationInfo, openedLatitude, openedLongitude, properUniform, properUniformDetail, properlyGroomed, properlyGroomedDetail, validLicenses,
            validLicensesDetail, vehicleDocsDetail, vehicleConditionDetail, vehicleDocsPresent, vehicleDocsPresentDetail, vehicleGoodCondition, vehicleServiceRequired, vehicleServiceRequiredDetail } = req.body;

        const officerAttachments = req.files.officerAttachments || [];
        const vehicleAttachments = req.files.vehicleAttachments || [];

        const officerAttachmentsPaths = officerAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const vehicleAttachmentsPaths = vehicleAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const fieldInspectionData = new FieldInspection({
            entityId,
            additionalComments,
            adminQuestions,
            adminQuestionDetail,
            alert,
            alertDetail,
            clientSiteId,
            createdAccuracyFeet,
            createdDistanceFromSiteFeet,
            createdHasLocationInfo,
            createdLatitude,
            createdLongitude,
            DARCompleted,
            DARCompletedDetail,
            deviceInfo,
            deviceType,
            distracted,
            distractedDetail,
            inspectedOfficer,
            knowPostOrders,
            knowPostOrdersDetail,
            meetClient,
            meetClientDetail,
            officerAttachments: officerAttachmentsPaths,
            openedAccuracyFeet,
            openedDateUtc,
            openedDistanceFromSiteFeet,
            openedHasLocationInfo,
            openedLatitude,
            openedLongitude,
            properUniform,
            properUniformDetail,
            properlyGroomed,
            properlyGroomedDetail,
            validLicenses,
            validLicensesDetail,
            vehicleDocsDetail,
            vehicleConditionDetail,
            vehicleDocsPresent,
            vehicleDocsPresentDetail,
            vehicleGoodCondition,
            vehicleAttachments: vehicleAttachmentsPaths,
            vehicleServiceRequired,
            vehicleServiceRequiredDetail
        });

        const savedData = await fieldInspectionData.save();

        return res.status(201).json({ success: true, message: "Field Inspection Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.fieldInspectionUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            entityId, additionalComments, adminQuestions, adminQuestionDetail, alert, alertDetail, clientSiteId, createdAccuracyFeet, createdDistanceFromSiteFeet,
            createdHasLocationInfo, createdLatitude, createdLongitude, DARCompleted, DARCompletedDetail, deviceInfo, deviceType, distracted, distractedDetail,
            inspectedOfficer, knowPostOrders, knowPostOrdersDetail, meetClient, meetClientDetail, openedAccuracyFeet, openedDateUtc, openedDistanceFromSiteFeet,
            openedHasLocationInfo, openedLatitude, openedLongitude, properUniform, properUniformDetail, properlyGroomed, properlyGroomedDetail, validLicenses,
            validLicensesDetail, vehicleDocsDetail, vehicleConditionDetail, vehicleDocsPresent, vehicleGoodCondition, vehicleServiceRequired, vehicleServiceRequiredDetail, approvedBy
        } = req.body;

        const officerAttachments = req.files.officerAttachments || [];
        const vehicleAttachments = req.files.vehicleAttachments || [];

        const officerAttachmentsPaths = officerAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const vehicleAttachmentsPaths = vehicleAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const existingInspection = await FieldInspection.findById(id);

        if (!existingInspection) {
            return res.status(404).json({ success: false, message: "Field Inspection not found" });
        }

        const updateData = {
            entityId,
            additionalComments,
            adminQuestions,
            adminQuestionDetail,
            alert,
            alertDetail,
            clientSiteId,
            createdAccuracyFeet,
            createdDistanceFromSiteFeet,
            createdHasLocationInfo,
            createdLatitude,
            createdLongitude,
            DARCompleted,
            DARCompletedDetail,
            deviceInfo,
            deviceType,
            distracted,
            distractedDetail,
            inspectedOfficer,
            knowPostOrders,
            knowPostOrdersDetail,
            meetClient,
            meetClientDetail,
            openedAccuracyFeet,
            openedDateUtc,
            openedDistanceFromSiteFeet,
            openedHasLocationInfo,
            openedLatitude,
            openedLongitude,
            properUniform,
            properUniformDetail,
            properlyGroomed,
            properlyGroomedDetail,
            validLicenses,
            validLicensesDetail,
            vehicleDocsDetail,
            vehicleConditionDetail,
            vehicleDocsPresent,
            vehicleGoodCondition,
            vehicleServiceRequired,
            vehicleServiceRequiredDetail,
            approvedBy
        };

        if (officerAttachments.length > 0) {
            updateData.officerAttachments = [
                ...existingInspection.officerAttachments,
                ...officerAttachmentsPaths 
            ];
        }

        if (vehicleAttachments.length > 0) {
            updateData.vehicleAttachments = [
                ...existingInspection.vehicleAttachments, 
                ...vehicleAttachmentsPaths 
            ];
        }

        const updatedData = await FieldInspection.findByIdAndUpdate(id, updateData, { new: true });

        if (!updatedData) {
            return res.status(404).json({ success: false, message: "Field Inspection not found" });
        }

        return res.status(200).json({ success: true, message: "Field Inspection updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};


module.exports.fieldInspectionGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await FieldInspection.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Field Inspection Data Get Successfully.";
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

module.exports.getAllfieldInspections = async (req, res) => {
    try {
        const count = await FieldInspection.countDocuments();
        const getData = await FieldInspection.find();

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
                message: "Field Inspections retrieved successfully.",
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

module.exports.fieldInspectionDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await FieldInspection.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Field Inspection Deleted Successfully.";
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

        const inspection = await FieldInspection.findById(reportId);

        if (!inspection) {
            return res.status(404).json({ success: false, message: "Field Inspection not found" });
        }

        const updatedOfficerAttachments = inspection.officerAttachments.filter(
            attachment => attachment._id.toString() !== attachmentId
        );

        const updatedVehicleAttachments = inspection.vehicleAttachments.filter(
            attachment => attachment._id.toString() !== attachmentId
        );

        if (
            updatedOfficerAttachments.length === inspection.officerAttachments.length &&
            updatedVehicleAttachments.length === inspection.vehicleAttachments.length
        ) {
            return res.status(404).json({ success: false, message: "Attachment not found" });
        }

        inspection.officerAttachments = updatedOfficerAttachments;
        inspection.vehicleAttachments = updatedVehicleAttachments;

        await inspection.save();

        return res.status(200).json({
            success: true,
            message: "Attachment removed successfully",
            data: inspection
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};
