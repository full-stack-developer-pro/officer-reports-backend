const EmailEnquiryLead = require("../models/emailEnquiryLeadsModel");

exports.createEmailEnquiryLead = async (req, res) => {
    try {
        const emailEnquiryLead = new EmailEnquiryLead(req.body);

        await emailEnquiryLead.save();

        res.status(201).json({
            success: true,
            message: "Email enquiry lead created successfully.",
            data: emailEnquiryLead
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

exports.getEmailEnquiryLeads = async (req, res) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const emailEnquiryLeads = await EmailEnquiryLead.find()
        .sort({ createdAt: -1 })
        .populate("followUpBy", "name")
        .skip(parseInt(skip))
        .limit(parseInt(limit));

        res.status(200).json({
            success: true,
            message: "Email enquiry leads retrieved successfully.",
            data: emailEnquiryLeads,
            pagination: {
                total: await EmailEnquiryLead.countDocuments(),
                page: parseInt(page),
                limit: parseInt(limit)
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

exports.getEmailEnquiryLeadById = async (req, res) => {
    try {
        const { id } = req.params;
        const emailEnquiryLead = await EmailEnquiryLead.findById(id)
        .populate("followUpBy", "name");

        if (!emailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Email enquiry lead retrieved successfully.",
            data: emailEnquiryLead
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

exports.updateEmailEnquiryLead = async (req, res) => {
    try {
        const emailEnquiryLead = await EmailEnquiryLead.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!emailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }
        res.status(200).json({
            success: true,
            message: "Email enquiry lead updated successfully.",
            data: emailEnquiryLead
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

exports.deleteEmailEnquiryLead = async (req, res) => {
    try {
        const emailEnquiryLead = await EmailEnquiryLead.findByIdAndDelete(req.params.id);

        if (!emailEnquiryLead) {
            return res.status(404).json({
                success: false,
                message: "Email enquiry lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Email enquiry lead deleted successfully."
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

exports.filterEmailEnquiryLeads = async (req, res) => {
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

        const emailEnquiryLeads = await EmailEnquiryLead.find(filter)
        .sort({ createdAt: -1 })
        .populate("followUpBy", "name")
        .skip(skip).limit(limit);

        res.status(200).json({
            success: true,
            message: "Email enquiry leads filtered successfully.",
            data: emailEnquiryLeads,
            pagination: {
                total: await EmailEnquiryLead.countDocuments(filter),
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