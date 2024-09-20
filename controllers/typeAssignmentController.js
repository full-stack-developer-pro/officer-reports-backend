const TypeAssignment = require("../models/typeAssignmentModel");
const response = require("../services/response");

module.exports.typeAssignmentCreateOrUpdate = async (req, res) => {
    try {
        const { typeListId, typeIds, adminId, category } = req.body;

        let existingRecord = await TypeAssignment.findOne({ typeListId });

        if (existingRecord) {
    
            existingRecord.typeIds = [...new Set([...existingRecord.typeIds, ...typeIds])];
            existingRecord.adminId = adminId;
            existingRecord.category = category;

            const updatedData = await existingRecord.save();

            return res.status(200).json({
                success: true,
                message: "Changes have been saved successfully.",
                data: updatedData,
            });
        } else {
            
            const newData = new TypeAssignment({
                typeListId,
                typeIds,
                adminId,
                category,
            });

            const savedData = await newData.save();

            return res.status(201).json({
                success: true,
                message: "Type assigned successfully.",
                data: savedData,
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

module.exports.typeAssignmentGetById = async (req, res) => {
    try {
        const { typeListId } = req.params;

        const getData = await TypeAssignment.findOne({ typeListId: typeListId })
            .populate({
                path: "typeListId",
                select: "listName"
            })
            .populate({
                path: "typeIds",
                select: "typeName"
            });
        ;

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Assignment Not Found.";
            response.data = null;
            res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Assignment Get Successfully.";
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

module.exports.getAllAssignment = async (req, res) => {
    const { category } = req.query;
    const query = category ? { category } : {};
    try {
        const getData = await TypeAssignment.find(query)
            .populate("typeListId")
            .populate("typeIds")
            .populate({
                path: "adminId",
                select: "firstName"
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
                message: "Assignments retrieved successfully.",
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

module.exports.assignmentDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await TypeAssignment.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Assignment Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Type Assignment Deleted Successfully.";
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
