const ListType = require("../models/listTypeModel");
const response = require("../services/response");

module.exports.createListType = async (req, res) => {
    try {
        const { color, typeName, category } = req.body;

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
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "List Type added successfully.",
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

module.exports.updateListType = async (req, res) => {
    try {
        const { id } = req.params;
        const { color, typeName } = req.body;

        const existingTypeName = await ListType.findOne({ typeName, _id: { $ne: id } });
        if (existingTypeName) {
            return res.status(400).json({
                success: false,
                message: "This Type Name already exists. Please try with a different name.",
                data: null,
            });
        }

        const updatedListType = await ListType.findByIdAndUpdate(
            id,
            { color, typeName },
            { new: true, runValidators: true }
        );

        if (!updatedListType) {
            return res.status(404).json({
                success: false,
                message: "List Type not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "List Type updated successfully.",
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

module.exports.listTypeGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await ListType.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "List Type Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "List Type Get Successfully.";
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

module.exports.getAllListTypes = async (req, res) => {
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
                message: "List Types retrieved successfully.",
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

module.exports.listTypeDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await ListType.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "List Type Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "List Type Deleted Successfully.";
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
