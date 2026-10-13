const FollowUpScript = require("../models/followUpScriptModel");

exports.createFollowUpScript = async (req, res) => {
    try {
        const { industryId, content, additionalInfo } = req.body;

        const script = await FollowUpScript.create({ industryId, content, additionalInfo });
        await script.populate("industryId", "name");

        res.status(201).json({
            success: true,
            message: "Follow-up script created successfully.",
            data: script
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error creating follow-up script.",
            error: error.message
        });
    }
};

exports.getAllFollowUpScripts = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;
        const { industryId, search, content } = req.query;

        const filter = {};
        if (industryId) {
            filter.industryId = industryId;
        }

        const searchKeyword = search || content;
        if (searchKeyword) {
            filter.content = { $regex: searchKeyword, $options: "i" };
        }

        let query = FollowUpScript.find(filter)
            .populate("industryId", "name")
            .sort({ createdAt: -1 });

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const scripts = await query;
        const total = await FollowUpScript.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Follow-up scripts retrieved successfully.",
            data: scripts,
            pagination: page && limit ? {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            } : null
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving follow-up scripts.",
            error: error.message
        });
    }
};

exports.getFollowUpScriptById = async (req, res) => {
    try {
        const { id } = req.params;
        const script = await FollowUpScript.findById(id).populate("industryId", "name");

        if (!script) {
            return res.status(404).json({
                success: false,
                message: "Follow-up script not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Follow-up script retrieved successfully.",
            data: script
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving follow-up script.",
            error: error.message
        });
    }
};

exports.getByIndustryId = async (req, res) => {
    try {
        const { industryId } = req.params;
        const scripts = await FollowUpScript.find({ industryId })
            .populate("industryId", "name")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            message: "Follow-up scripts for industry retrieved successfully.",
            data: scripts
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving follow-up scripts by industry.",
            error: error.message
        });
    }
};

exports.updateFollowUpScript = async (req, res) => {
    try {
        const { id } = req.params;
        const { industryId, content, additionalInfo } = req.body;

        const updateData = {};
        if (industryId !== undefined) updateData.industryId = industryId;
        if (content !== undefined) updateData.content = content;
        if (additionalInfo !== undefined) updateData.additionalInfo = additionalInfo;

        const script = await FollowUpScript.findByIdAndUpdate(id, updateData, { new: true })
            .populate("industryId", "name");

        if (!script) {
            return res.status(404).json({
                success: false,
                message: "Follow-up script not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Follow-up script updated successfully.",
            data: script
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error updating follow-up script.",
            error: error.message
        });
    }
};

exports.deleteFollowUpScript = async (req, res) => {
    try {
        const { id } = req.params;
        const script = await FollowUpScript.findByIdAndDelete(id);

        if (!script) {
            return res.status(404).json({
                success: false,
                message: "Follow-up script not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Follow-up script deleted successfully.",
            data: script
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error deleting follow-up script.",
            error: error.message
        });
    }
};
