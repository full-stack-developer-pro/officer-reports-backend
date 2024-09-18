const ListType = require("../models/typeListModel");
const response = require("../services/response");

module.exports.createListType = async (req, res) => {
    try {
        const { listName, adminId, isDefault, category } = req.body;

        const addData = new ListType({
            listName,
            adminId,
            isDefault,
            category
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


module.exports.updateTypeList = async (req, res) => {
    try {
        const { id } = req.params;
        const { listName, isDefault } = req.body;

        const updatedListType = await ListType.findByIdAndUpdate(
            id,
            { listName, isDefault },
            { new: true, runValidators: true }
        );

        if (!updatedListType) {
            return res.status(404).json({
                success: false,
                message: "Type list not found.",
                data: null,
            });
        }
        return res.status(200).json({
            success: true,
            message: "Type List Updated Successfully.",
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

module.exports.typeListGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await ListType.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Type List Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Type List Get Successfully.";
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

module.exports.getAllTypeLists = async (req, res) => {
    try {
        const { category } = req.query;
        const query = category ? { category } : {};

        const getData = await ListType.find(query);

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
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

module.exports.typeListDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const data = await ListType.findById(_id);

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Type List Not Found.",
                data: null
            });
        }

        if (data.isDefault) {
            return res.status(400).json({
                success: false,
                message: "can't be deleted. It is the default list.",
                data: null
            });
        }
        const deletedData = await ListType.findByIdAndDelete(_id);

        return res.status(200).json({
            success: true,
            message: "Type List Deleted Successfully.",
            data: deletedData
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};

