const Category = require("../models/categoriesModel");
const response = require("../services/response");

module.exports.addCategory = async (req, res) => {
    try {
        const { adminId, categoryName, parentId, type  } = req.body;

        const existingCategory = await Category.findOne({ categoryName, type });

        if (existingCategory) {
            return res.status(400).json({
                success: false,
                message: "Category already exists with the name.",
                data: null,
            });
        }

        const addData = new Category({
            adminId, categoryName, parentId, type
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Category added successfully.",
            data: savedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.updateCategory = async (req, res) => {
    try {
        const { _id } = req.params;
        const {  categoryName, parentId, } = req.body;

        const updatedData = await Category.findByIdAndUpdate(
            _id,
            {  categoryName, parentId, },
            { new: true, runValidators: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "data not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Category updated successfully.",
            data: updatedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.categoryGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Category.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Category Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllCategories = async (req, res) => {
    try {
        const { type } = req.query;
        const getData = await Category.find({type: type})
                         .populate({
                            path: "parentId",
                            select: "categoryName"
                         });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Categories retrieved successfully.",
                data: getData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.categoryDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await Category.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Category Deleted Successfully.";
            response.data = Data;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllByParentId = async (req, res) => {
    try {
        const { parentId } = req.params;

        const getData = await Category.find({parentId: parentId})
                         .populate({
                            path: "parentId",
                            select: "categoryName"
                         });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Categories retrieved successfully.",
                data: getData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};