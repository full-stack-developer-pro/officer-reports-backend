const SiteAssignment = require("../models/siteAssignmentModel");
const response = require("../services/response");

module.exports.siteAssignmentCreate = async (req, res) => {
    try {
        const { typeListId, siteIds, adminId, category } = req.body;

        const addData = new SiteAssignment({
            typeListId,
            siteIds,
            adminId,
            category
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Sites Assign successfully.",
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

module.exports.updateSiteAssignment = async (req, res) => {
    try {
        const { id } = req.params;
        const { typeListId, siteIds, } = req.body;


        const updatedListType = await SiteAssignment.findByIdAndUpdate(
            id,
            { typeListId, siteIds },
            { new: true, runValidators: true }
        );

        if (!updatedListType) {
            return res.status(404).json({
                success: false,
                message: "Assignment not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Site Assignment updated successfully.",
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

module.exports.siteAssignmentGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await SiteAssignment.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Assignment Not Found.";
            response.data = null;
            res.status(404).json(response);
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

module.exports.getAllSiteAssignment = async (req, res) => {
    const { category } = req.query;
    const query = category ? { category } : {};
    try {
        const getData = await SiteAssignment.find(query)
            .populate("typeListId")
            .populate("siteIds")
            .populate({
                path: "adminId",
                select: "firstName"
            });

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Site Assignments retrieved successfully.",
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

        const Data = await SiteAssignment.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Assignment Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Site Assignment Deleted Successfully.";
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
