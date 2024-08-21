const ListType = require("../models/listTypeModel");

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