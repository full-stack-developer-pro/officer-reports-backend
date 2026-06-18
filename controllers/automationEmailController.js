const AutomatedEmailModel = require("../models/automationEmailModel");

module.exports.createAutomatedEmail = async (req, res) => {
    try {
        const { type, subject, emailContent, officerNamePlaceholder, shiftHourTimings } = req.body;

        const newAutomatedEmail = new AutomatedEmailModel({
            type,
            subject,
            emailContent,
            officerNamePlaceholder,
            shiftHourTimings,
        });

        const savedAutomatedEmail = await newAutomatedEmail.save();

        return res.status(201).json({
            success: true,
            message: "Automated email created successfully.",
            data: savedAutomatedEmail,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};

module.exports.getAllAutomatedEmails = async (req, res) => {
    try {
        const automatedEmails = await AutomatedEmailModel.find();

        return res.status(200).json({
            success: true,
            message: "Automated emails retrieved successfully.",
            data: automatedEmails,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};

module.exports.getAutomatedEmailById = async (req, res) => {
    try {
        const { id } = req.params;
        const automatedEmail = await AutomatedEmailModel.findById(id);

        if (!automatedEmail) {
            return res.status(404).json({
                success: false,
                message: "Automated email not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Automated email retrieved successfully.",
            data: automatedEmail,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};

module.exports.updateAutomatedEmail = async (req, res) => {
    try {
        const { id } = req.params;
        const { type, subject, emailContent, officerNamePlaceholder, shiftHourTimings } = req.body;

        const updatedAutomatedEmail = await AutomatedEmailModel.findByIdAndUpdate(id, {
            type,
            subject,
            emailContent,
            officerNamePlaceholder,
            shiftHourTimings,
        }, { new: true });

        if (!updatedAutomatedEmail) {
            return res.status(404).json({
                success: false,
                message: "Automated email not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Automated email updated successfully.",
            data: updatedAutomatedEmail,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};

module.exports.deleteAutomatedEmail = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedAutomatedEmail = await AutomatedEmailModel.findByIdAndDelete(id);

        if (!deletedAutomatedEmail) {
            return res.status(404).json({
                success: false,
                message: "Automated email not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Automated email deleted successfully.",
            data: deletedAutomatedEmail,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
            error: error.message,
        });
    }
};