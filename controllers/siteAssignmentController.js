const SiteAssignment = require("../models/siteAssignmentModel");
const response = require("../services/response");

module.exports.siteAssignmentCreateOrUpdate = async (req, res) => {
    try {
        const { typeListId, siteIds, adminId, category } = req.body;

        let existingRecord = await SiteAssignment.findOne({ typeListId });

        if (existingRecord) {
    
            existingRecord.siteIds = [...new Set([...existingRecord.siteIds, ...siteIds])];
            existingRecord.adminId = adminId;
            existingRecord.category = category;

            const updatedData = await existingRecord.save();

            return res.status(200).json({
                success: true,
                message: "Changes have been saved successfully.",
                data: updatedData,
            });
        } else {
            
            const newData = new SiteAssignment({
                typeListId,
                siteIds,
                adminId,
                category,
            });

            const savedData = await newData.save();

            return res.status(201).json({
                success: true,
                message: "Site assigned successfully.",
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

module.exports.siteAssignmentGetById = async (req, res) => {
    try {
        const {typeListId } = req.params;

        const getData = await SiteAssignment.findOne({typeListId:typeListId})
                          .populate({
                            path: "typeListId",
                            select: "listName"
                          })
                          .populate({
                            path: "siteIds",
                            select: "siteName"
                          });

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
            return res.status(200).json({
                success: true,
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
