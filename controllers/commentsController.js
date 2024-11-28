const Comment = require("../models/commentsModel");
const response = require("../services/response");

module.exports.addComment = async (req, res) => {
    try {
        const { adminId, reportId, comment, relatedSection, type } = req.body;

        const addData = new Comment({
            adminId, 
            reportId,
            comment, 
            relatedSection, 
            type
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Comment added successfully.",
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

module.exports.getComments = async (req, res) => {
    try {
        const { type } = req.query;
        const { reportId } = req.params;
        const getData = await Comment.find({reportId: reportId, type: type})
                         .populate({
                            path: "adminId",
                            select: "firstName lastName"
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
                message: "Comments retrieved successfully.",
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