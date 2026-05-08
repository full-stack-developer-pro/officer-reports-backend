const EmployeeSeparationReport = require("../models/employeeSeparationModel");

module.exports.createSeparationReport = async (req, res) => {
    try {
        const separationReport = new EmployeeSeparationReport(req.body);
        await separationReport.save();
        res.status(201).json({ success: true, message: "Employee separation report created successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.getAllSeparationReports = async (req, res) => {
    try {
        const separationReports = await EmployeeSeparationReport.find()
        .populate('userId', 'firstName lastName')
        .populate('siteId', 'siteName')
        .sort({ createdAt: -1 });
        res.status(200).json({ success: true, message: "Separation reports retrieved successfully", data: separationReports });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.getSeparationReportById = async (req, res) => {
    try {
        const separationReport = await EmployeeSeparationReport.findById(req.params.id)
        .populate('userId', 'firstName lastName')
        .populate('siteId', 'siteName');
        if (!separationReport) {
            return res.status(404).json({ success: false, message: "Separation report not found", data: null });
        }
        res.status(200).json({ success: true, message: "Separation report retrieved successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.updateSeparationReport = async (req, res) => {
    try {
        const separationReport = await EmployeeSeparationReport.findByIdAndUpdate(req.params.id, req.body, { new: true })

        if (!separationReport) {
            return res.status(404).json({ success: false, message: "Separation report not found", data: null });
        }

        res.status(200).json({ success: true, message: "Separation report updated successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }   
};

module.exports.deleteSeparationReport = async (req, res) => {
    try {
        const separationReport = await EmployeeSeparationReport.findByIdAndDelete(req.params.id);
        if (!separationReport) {
            return res.status(404).json({ success: false, message: "Separation report not found", data: null });
        }

        res.status(200).json({ success: true, message: "Separation report deleted successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.getByUserId = async (req, res) => {
    try {
        const separationReports = await EmployeeSeparationReport.find({ userId: req.params.userId })
        .populate('userId', 'firstName lastName')
        .populate('siteId', 'siteName')
        .sort({ createdAt: -1 });
        res.status(200).json({ success: true, message: "Separation reports retrieved successfully", data: separationReports });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};