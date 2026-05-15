const PhoneCallLead = require("../models/phoneCallLeadsModel");

exports.createPhoneCallLead = async (req, res) => {
    try {
        const newPhoneCallLead = new PhoneCallLead({ ...req.body });

        const savedPhoneCallLead = await newPhoneCallLead.save();

        res.status(201).json({
            success: true,
            message: "Phone call lead created successfully.",
            data: savedPhoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.getPhoneCallLeads = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const filter = {};
    
        const phoneCallLeads = await PhoneCallLead.find(filter)
        .populate("followUpBy", "name")
        .sort({ createdAt: -1 })
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            message: "Phone call leads retrieved successfully.",
            data: phoneCallLeads
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.getById = async (req, res) => {
    try {
        const { id } = req.params;
        const phoneCallLead = await PhoneCallLead.findById(id)
        .populate("followUpBy", "name");

        if (!phoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Phone call lead retrieved successfully.",
            data: phoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.updatePhoneCallLead = async (req, res) => {
    try {
        const phoneCallLead = await PhoneCallLead.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!phoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Phone call lead updated successfully.",
            data: phoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.deletePhoneCallLead = async (req, res) => {
    try {
        const phoneCallLead = await PhoneCallLead.findByIdAndDelete(req.params.id);

        if (!phoneCallLead) {
            return res.status(404).json({
                success: false,
                message: "Phone call lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Phone call lead deleted successfully.",
            data: phoneCallLead
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.filterPhoneCallLeads = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { name, status, type } = req.query;
        const filter = {};

        if (name) {
            filter.$or = [
                { name: { $regex: name, $options: "i" } },
                { email: { $regex: name, $options: "i" } },
                { company: { $regex: name, $options: "i" } }
            ];
        }

        if (status) {
            filter.status = status;
        }

        if (type) {
            filter.type = type;
        }

        const phoneCallLeads = await PhoneCallLead.find(filter)
        .sort({ createdAt: -1 })
        .populate("followUpBy", "name")
        .skip(skip).limit(limit);

        res.status(200).json({
            success: true,
            message: "Phone call leads filtered successfully.",
            data: phoneCallLeads,
            pagination: {
                total: await PhoneCallLead.countDocuments(filter),
                page,
                limit
            }
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};