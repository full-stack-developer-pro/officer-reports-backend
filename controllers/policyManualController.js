const PolicyManual = require("../models/policyManualModel");
const response = require("../services/response");

module.exports.policyManualAdd = async (req, res) => {
    try {
        const { adminId, title, details, categoryName, subCategoryName, promotions} = req.body;

        const attachments  = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const reportData = new PolicyManual({
            adminId,
            title, 
            details, 
            categoryName, 
            subCategoryName, 
            promotions,
            attachments: attachmentsPaths
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Policy Manual Added successfully.", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.policyGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await PolicyManual.findById(_id)
        .populate({
            path: "categoryName",
            select: "categoryName"
         })
         .populate({
            path: "subCategoryName",
            select: "categoryName"
         });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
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

module.exports.getAllPolicyManual = async (req, res) => {
    try {
        const count = await PolicyManual.countDocuments();
        const getData = await PolicyManual.find()
                         .populate({
                            path: "categoryName",
                            select: "categoryName"
                         })
                         .populate({
                            path: "subCategoryName",
                            select: "categoryName"
                         });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
                count: count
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

module.exports.policyManualUpdate = async (req, res) => {
    try {
        const { _id } = req.params;
        const { title, details } = req.body;
        
        const attachments = req.files;
        let attachmentsPaths = [];

        if (attachments && attachments.length > 0) {
            attachmentsPaths = attachments.map((image) => ({
                path: image.path,
                url: `/uploads/${image.filename}`,
            }));
        }

        const reportData = await PolicyManual.findById(_id);

        if (!reportData) {
            return res.status(404).json({ success: false, message: "Policy Manual not found" });
        }

        reportData.title = title || reportData.title;
        reportData.details = details || reportData.details;

        //for append
        // if (attachmentsPaths.length > 0) {  
        //     reportData.attachments = [...reportData.attachments, ...attachmentsPaths];
        // }

        if (attachmentsPaths.length > 0) {
            reportData.attachments = attachmentsPaths;
        }

        const updatedData = await reportData.save();

        return res.status(200).json({ success: true, message: "Policy Updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.policyDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await PolicyManual.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Deleted Successfully.";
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