const OpenEmailLeads = require("../models/openEmailsLeadsModel");

exports.createOpenEmailLead = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.create(req.body);

        res.status(201).json({
            success: true,
            message: "Open email lead created successfully.",
            data: openEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error creating open email lead.",
            error: error.message
        });
    }
};

exports.getAllOpenEmailLeads = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const openEmailLeads = await OpenEmailLeads.find()
            .sort({ createdAt: -1 })
            .populate("followUpBy", "name")
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            message: "Open email leads retrieved successfully.",
            data: openEmailLeads,
            pagination: {
                total: await OpenEmailLeads.countDocuments(),
                page,
                limit
            }
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error retrieving open email leads.",
            error: error.message
        });
    }
};

exports.getOpenEmailLeadById = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.findById(req.params.id)
            .populate("followUpBy", "name");

        if (!openEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Open email lead retrieved successfully.",
            data: openEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error retrieving open email lead.",
            error: error.message
        });
    }
};

exports.updateOpenEmailLead = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.findByIdAndUpdate(req.params.id, req.body, { new: true });

        if (!openEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Open email lead updated successfully.",
            data: openEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error updating open email lead.",
            error: error.message
        });
    }
};

exports.deleteOpenEmailLead = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.findByIdAndDelete(req.params.id);

        if (!openEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Open email lead deleted successfully."
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error deleting open email lead.",
            error: error.message
        });
    }
};

exports.filterOpenEmailLeads = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { status, type, name } = req.query;
        const filter = {};

        if (status) {
            filter.status = status;
        }

        if (type) {
            filter.type = type;
        }

        if (name) {
            filter.$or = [
                { name: { $regex: name, $options: "i" } },
                { email: { $regex: name, $options: "i" } },
                { company: { $regex: name, $options: "i" } }
            ];
        }

        const openEmailLeads = await OpenEmailLeads.find(filter)
            .sort({ createdAt: -1 })
            .populate("followUpBy", "name")
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            message: "Open email leads filtered successfully.",
            data: openEmailLeads,
            pagination: {
                total: await OpenEmailLeads.countDocuments(filter),
                page,
                limit
            }
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error filtering open email leads.",
            error: error.message
        });
    }
};