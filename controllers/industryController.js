const Industry = require("../models/industryModel");

exports.createIndustry = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Industry name is required."
            });
        }

        const industry = await Industry.create({ name });

        res.status(201).json({
            success: true,
            message: "Industry created successfully.",
            data: industry
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error creating industry.",
            error: error.message
        });
    }
};

exports.getAllIndustries = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;
        const { search, name } = req.query;

        const filter = {};
        const searchKeyword = search || name;
        if (searchKeyword) {
            filter.name = { $regex: searchKeyword, $options: "i" };
        }

        let query = Industry.find(filter).sort({ createdAt: -1 });

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const industries = await query;
        const total = await Industry.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Industries retrieved successfully.",
            data: industries,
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
            message: "Error retrieving industries.",
            error: error.message
        });
    }
};

exports.getIndustryById = async (req, res) => {
    try {
        const { id } = req.params;
        const industry = await Industry.findById(id);

        if (!industry) {
            return res.status(404).json({
                success: false,
                message: "Industry not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Industry retrieved successfully.",
            data: industry
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving industry.",
            error: error.message
        });
    }
};

exports.updateIndustry = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        const industry = await Industry.findByIdAndUpdate(id, { name }, { new: true });

        if (!industry) {
            return res.status(404).json({
                success: false,
                message: "Industry not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Industry updated successfully.",
            data: industry
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error updating industry.",
            error: error.message
        });
    }
};

exports.deleteIndustry = async (req, res) => {
    try {
        const { id } = req.params;
        const industry = await Industry.findByIdAndDelete(id);

        if (!industry) {
            return res.status(404).json({
                success: false,
                message: "Industry not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Industry deleted successfully.",
            data: industry
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error deleting industry.",
            error: error.message
        });
    }
};
