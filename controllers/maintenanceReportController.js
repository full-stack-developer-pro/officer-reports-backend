const MaintenanceReport = require("../models/maintenanceReportModel");
const response = require("../services/response");

module.exports.maintenanceReportAdd = async (req, res) => {
    try {
        const { afterTypeChange, clientSiteId, details, emailClient, maintenanceTypeId, notification, typeIfOther, userId } = req.body;

        const attachments  = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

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

        return res.status(201).json({ success: true, message: "Maintenance Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.maintenanceReportUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { afterTypeChange, clientSiteId, details, emailClient, maintenanceTypeId, notification, typeIfOther } = req.body;

        const attachments = req.files;
        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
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

        const getData = await MaintenanceReport.findById(_id);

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
        const getData = await MaintenanceReport.find();

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Maintenance Reports retrieved successfully.",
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

