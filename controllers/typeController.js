const ListType = require("../models/typeModel");
const response = require("../services/response");

module.exports.addType = async (req, res) => {
    try {
        const { color, typeName, category, adminId } = req.body;

        const existingTypeName = await ListType.findOne({ typeName });
        if (existingTypeName) {
            return res.status(400).json({
                success: false,
                message: "This Type Name already exists. Please try with a different name.",
                data: null,
            });
        }

        const addData = new ListType({
            color,
            typeName,
            category,
            adminId
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Type added successfully.",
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

module.exports.updateType = async (req, res) => {
    try {
        const { id } = req.params;
        const { color, typeName } = req.body;

        const existingType = await ListType.findById(id);
        if (!existingType) {
            return res.status(404).json({
                success: false,
                message: "Type not found.",
                data: null,
            });
        }

        if (existingType.typeName !== typeName) {
            const duplicateType = await ListType.findOne({
                typeName,
                _id: { $ne: id },
            });
            if (duplicateType) {
                return res.status(400).json({
                    success: false,
                    message: "Type Name already exists. Please try with a different name.",
                    data: null,
                });
            }
        }
        const updatedListType = await ListType.findByIdAndUpdate(
            id,
            { color, typeName },
            { new: true, runValidators: true }
        );

        return res.status(200).json({
            success: true,
            message: "Type updated successfully.",
            data: updatedListType,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.typeGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await ListType.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Type Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Type Get Successfully.";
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

module.exports.getAllLists = async (req, res) => {
    const { category } = req.query;
    const query = category ? { category } : {};

    try {
        const getData = await ListType.find(query);

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Types retrieved successfully.",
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

module.exports.typeDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await ListType.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Type Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Type Deleted Successfully.";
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
