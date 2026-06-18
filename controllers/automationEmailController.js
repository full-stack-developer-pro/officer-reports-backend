const AutomatedEmailModel = require("../models/automationEmailModel");

module.exports.createAutomatedEmail = async (req, res) => {
    try {
        const {
            type,
            subject,
            emailContent,
            officerNamePlaceholder,
            shiftHourTimings,
        } = req.body;

        const automatedEmail = await AutomatedEmailModel.findOneAndUpdate(
            { type },
            {
                $set: {
                    subject,
                    emailContent,
                    officerNamePlaceholder,
                    shiftHourTimings,
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Automated email saved successfully.",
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

module.exports.getAutomatedEmail = async (req, res) => {
    try {
        const { type } = req.query;

        if (!type) {
            return res.status(400).json({
                success: false,
                message: "type is required",
            });
        }

        const automatedEmail = await AutomatedEmailModel.findOne({ type });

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