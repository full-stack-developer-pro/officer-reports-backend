const IndustryServiceCategory = require("../models/industryServiceCategoryModel");

exports.createIndustryServiceCategory = async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Name is required.",
            });
        }

        const industryServiceCategory = await IndustryServiceCategory.create({ name });

        res.status(201).json({
            success: true,
            message: "Industry Service Category created successfully.",
            data: industryServiceCategory,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error creating Industry Service Category.",
            error: error.message,
        });
    }
};

exports.getAllIndustryServiceCategories = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;
        const { search, name } = req.query;

        const filter = {};
        const searchKeyword = search || name;
        if (searchKeyword) {
            filter.name = { $regex: searchKeyword, $options: "i" };
        }

        let query = IndustryServiceCategory.find(filter).sort({ createdAt: -1 });

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const data = await query;
        const total = await IndustryServiceCategory.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Industry Service Categories retrieved successfully.",
            data,
            pagination: page && limit ? {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            } : null,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving Industry Service Categories.",
            error: error.message,
        });
    }
};

exports.getIndustryServiceCategoryById = async (req, res) => {
    try {
        const { id } = req.params;
        const data = await IndustryServiceCategory.findById(id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Industry Service Category not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Industry Service Category retrieved successfully.",
            data,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving Industry Service Category.",
            error: error.message,
        });
    }
};

exports.updateIndustryServiceCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        const updatedData = await IndustryServiceCategory.findByIdAndUpdate(
            id,
            { name },
            { new: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "Industry Service Category not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Industry Service Category updated successfully.",
            data: updatedData,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error updating Industry Service Category.",
            error: error.message,
        });
    }
};

exports.deleteIndustryServiceCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedData = await IndustryServiceCategory.findByIdAndDelete(id);

        if (!deletedData) {
            return res.status(404).json({
                success: false,
                message: "Industry Service Category not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Industry Service Category deleted successfully.",
            data: deletedData,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error deleting Industry Service Category.",
            error: error.message,
        });
    }
};
