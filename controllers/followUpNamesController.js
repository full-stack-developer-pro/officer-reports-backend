const FollowUpName = require("../models/followUpNamesModel");

exports.createFollowUpName = async (req, res) => {
    try {
        const { name } = req.body;
        const newFollowUpName = new FollowUpName({ name });

        await newFollowUpName.save();

        res.status(201).json({
            success: true,
            message: "Follow-up name created successfully.",
            data: newFollowUpName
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

exports.getFollowUpNames = async (req, res) => {
    try {
        const followUpNames = await FollowUpName.find().sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            message: "Follow-up names retrieved successfully.",
            data: followUpNames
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
        const followUpName = await FollowUpName.findById(id);

        if (!followUpName) {
            return res.status(404).json({
                success: false,
                message: "Follow-up name not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Follow-up name retrieved successfully.",
            data: followUpName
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

exports.updateFollowUpName = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;
        const updatedFollowUpName = await FollowUpName.findByIdAndUpdate(id, { name }, { new: true });

        if (!updatedFollowUpName) {
            return res.status(404).json({
                success: false,
                message: "Follow-up name not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Follow-up name updated successfully.",
            data: updatedFollowUpName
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

exports.deleteFollowUpName = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedFollowUpName = await FollowUpName.findByIdAndDelete(id);

        if (!deletedFollowUpName) {
            return res.status(404).json({
                success: false,
                message: "Follow-up name not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Follow-up name deleted successfully.",
            data: deletedFollowUpName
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