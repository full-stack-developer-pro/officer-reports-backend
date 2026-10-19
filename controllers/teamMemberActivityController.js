const TeamMemberActivity = require("../models/teamMemberActivityModel");
const Officer = require("../models/officersModel");
const { deleteCloudinaryFiles } = require("../services/multerService");
const mongoose = require("mongoose");

const isAdminOrSuperAdmin = (role) => {
  return role === "activityadmin" || role === "activitysuperadmin";
};

module.exports.addActivity = async (req, res) => {
  try {
    const { title, description } = req.body;
    let { teamMemberId } = req.body;

    if (!title || !title.trim() || !description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title and description are required.",
        data: null,
      });
    }

    if (!isAdminOrSuperAdmin(req.info.role)) {
      teamMemberId = req.info._id;
    } else if (!teamMemberId) {
      teamMemberId = req.info._id;
    }

    const teamMember = await Officer.findById(teamMemberId).select("userName role");
    if (!teamMember) {
      return res.status(404).json({
        success: false,
        message: "Team member not found.",
        data: null,
      });
    }

    const files = (req.files || []).map((file) => ({
      _id: new mongoose.Types.ObjectId(),
      path: file.path || file.secure_url || file.url || "",
      url: file.secure_url || file.url || file.path || `/uploads/${file.filename}`,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      public_id: file.filename || file.public_id || "",
      uploadedDate: new Date(),
    }));

    const activity = new TeamMemberActivity({
      teamMemberId,
      title: title.trim(),
      description: description.trim(),
      files,
      status: "pending",
      reason: null,
      comments: null,
      resubmissionCount: 0,
      history: [],
    });

    const savedActivity = await activity.save();

    const populatedActivity = await TeamMemberActivity.findById(savedActivity._id)
      .populate("teamMemberId", "userName");

    return res.status(201).json({
      success: true,
      message: "Team member activity submitted successfully.",
      data: populatedActivity,
    });
  } catch (error) {
    console.error("Error adding team member activity:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason, comments } = req.body;

    const allowedStatuses = ["approved", "rejected", "needs_modification", "pending"];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(", ")}`,
        data: null,
      });
    }

    if (status === "rejected" && (!reason || !reason.trim())) {
      return res.status(400).json({
        success: false,
        message: "Reason is required when status is 'rejected'.",
        data: null,
      });
    }

    if (status === "needs_modification" && (!comments || !comments.trim())) {
      return res.status(400).json({
        success: false,
        message: "Comments are required when status is 'needs_modification'.",
        data: null,
      });
    }

    const activity = await TeamMemberActivity.findById(id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
        data: null,
      });
    }

    activity.status = status;
    activity.reason = status === "rejected" ? reason.trim() : null;
    activity.comments = status === "needs_modification" ? comments.trim() : null;
    activity.reviewedBy = req.info._id;
    activity.reviewedAt = new Date();

    const updatedActivity = await activity.save();

    const populated = await TeamMemberActivity.findById(updatedActivity._id)
      .populate("teamMemberId", "userName")
      .populate("reviewedBy", "userName")
      .populate("history.review.reviewedBy", "userName");

    return res.status(200).json({
      success: true,
      message: `Activity status updated to '${status}' successfully.`,
      data: populated,
    });
  } catch (error) {
    console.error("Error updating activity status:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.resubmitActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, resubmissionNote, replaceFiles, keepFileIds } = req.body;

    const activity = await TeamMemberActivity.findById(id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
        data: null,
      });
    }

    if (!isAdminOrSuperAdmin(req.info.role)) {
      if (activity.teamMemberId.toString() !== req.info._id.toString()) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You can only resubmit your own activities.",
          data: null,
        });
      }
    }

    if (activity.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "This activity has already been approved and cannot be resubmitted.",
        data: null,
      });
    }

    activity.history.push({
      version: activity.resubmissionCount + 1,
      title: activity.title,
      description: activity.description,
      files: activity.files,
      submittedAt: activity.updatedAt || activity.createdAt,
      resubmissionNote: activity.latestResubmissionNote || null,
      review: {
        status: activity.status,
        reason: activity.reason,
        comments: activity.comments,
        reviewedBy: activity.reviewedBy,
        reviewedAt: activity.reviewedAt,
      },
    });

    const newFiles = (req.files || []).map((file) => ({
      _id: new mongoose.Types.ObjectId(),
      path: file.path || file.secure_url || file.url || "",
      url: file.secure_url || file.url || file.path || `/uploads/${file.filename}`,
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      public_id: file.filename || file.public_id || "",
      uploadedDate: new Date(),
    }));

    if (replaceFiles === "true" || replaceFiles === true) {
      activity.files = newFiles;
    } else if (keepFileIds) {
      const idsToKeep = Array.isArray(keepFileIds)
        ? keepFileIds.map((k) => k.toString())
        : keepFileIds.split(",").map((k) => k.trim());
      const keptFiles = activity.files.filter((f) => idsToKeep.includes(f._id?.toString()));
      activity.files = [...keptFiles, ...newFiles];
    } else {
      activity.files = [...activity.files, ...newFiles];
    }

    if (title && title.trim()) {
      activity.title = title.trim();
    }
    if (description && description.trim()) {
      activity.description = description.trim();
    }

    activity.latestResubmissionNote = resubmissionNote ? resubmissionNote.trim() : null;
    activity.status = "pending";
    activity.reason = null;
    activity.comments = null;
    activity.reviewedBy = null;
    activity.reviewedAt = null;
    activity.resubmissionCount += 1;

    const saved = await activity.save();

    const populated = await TeamMemberActivity.findById(saved._id)
      .populate("teamMemberId", "userName")
      .populate("history.review.reviewedBy", "userName");

    return res.status(200).json({
      success: true,
      message: "Activity resubmitted successfully. It is now pending review.",
      data: populated,
    });
  } catch (error) {
    console.error("Error resubmitting activity:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getAllActivities = async (req, res) => {
  try {
    const { status, teamMemberId, search, startDate, endDate, page = 1, limit = 50 } = req.query;

    const query = {};

    if (!isAdminOrSuperAdmin(req.info.role)) {
      query.teamMemberId = new mongoose.Types.ObjectId(req.info._id);
    } else if (teamMemberId) {
      query.teamMemberId = new mongoose.Types.ObjectId(teamMemberId);
    }

    if (status && status.trim()) {
      query.status = status.trim();
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      query.$or = [{ title: searchRegex }, { description: searchRegex }];
    }

    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0)),
        $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)),
      };
    } else if (startDate) {
      query.createdAt = { $gte: new Date(new Date(startDate).setHours(0, 0, 0, 0)) };
    } else if (endDate) {
      query.createdAt = { $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)) };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 50);
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await TeamMemberActivity.countDocuments(query);

    const activities = await TeamMemberActivity.find(query)
      .populate("teamMemberId", "userName")
      .populate("reviewedBy", "userName")
      .populate("history.review.reviewedBy", "userName")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      message: "Activities fetched successfully.",
      data: activities,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching activities:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getMyActivities = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;

    const query = {
      teamMemberId: new mongoose.Types.ObjectId(req.info._id),
    };

    if (status && status.trim()) {
      query.status = status.trim();
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");
      query.$or = [{ title: searchRegex }, { description: searchRegex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 50);
    const skip = (pageNum - 1) * limitNum;

    const totalCount = await TeamMemberActivity.countDocuments(query);

    const activities = await TeamMemberActivity.find(query)
      .populate("teamMemberId", "userName")
      .populate("reviewedBy", "userName")
      .populate("history.review.reviewedBy", "userName")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      message: "My activities fetched successfully.",
      data: activities,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching my activities:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getActivityById = async (req, res) => {
  try {
    const { id } = req.params;

    const activity = await TeamMemberActivity.findById(id)
      .populate("teamMemberId", "userName")
      .populate("reviewedBy", "userName")
      .populate("history.review.reviewedBy", "userName");

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
        data: null,
      });
    }

    if (!isAdminOrSuperAdmin(req.info.role)) {
      if (activity.teamMemberId?._id?.toString() !== req.info._id.toString()) {
        return res.status(403).json({
          success: false,
          message: "Access denied.",
          data: null,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Activity fetched successfully.",
      data: activity,
    });
  } catch (error) {
    console.error("Error fetching activity by ID:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.updateActivity = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description } = req.body;

    const activity = await TeamMemberActivity.findById(id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
        data: null,
      });
    }

    if (!isAdminOrSuperAdmin(req.info.role)) {
      if (activity.teamMemberId.toString() !== req.info._id.toString()) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You can only update your own activity.",
          data: null,
        });
      }
    }

    if (title && title.trim()) activity.title = title.trim();
    if (description && description.trim()) activity.description = description.trim();

    if (req.files && req.files.length) {
      const newFiles = req.files.map((file) => ({
        _id: new mongoose.Types.ObjectId(),
        path: file.path || file.secure_url || file.url || "",
        url: file.secure_url || file.url || file.path || `/uploads/${file.filename}`,
        originalname: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        public_id: file.filename || file.public_id || "",
        uploadedDate: new Date(),
      }));
      activity.files.push(...newFiles);
    }

    const updated = await activity.save();

    return res.status(200).json({
      success: true,
      message: "Activity updated successfully.",
      data: updated,
    });
  } catch (error) {
    console.error("Error updating activity:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.deleteActivity = async (req, res) => {
  try {
    const { id } = req.params;

    const activity = await TeamMemberActivity.findById(id);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
        data: null,
      });
    }

    if (!isAdminOrSuperAdmin(req.info.role)) {
      if (
        activity.teamMemberId.toString() !== req.info._id.toString() ||
        activity.status !== "pending"
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You can only delete your own pending activities.",
          data: null,
        });
      }
    }

    if (activity.files && activity.files.length) {
      const publicIds = activity.files
        .map((f) => f.public_id)
        .filter(Boolean);
      if (publicIds.length) {
        deleteCloudinaryFiles(publicIds).catch((err) =>
          console.error("Cloudinary file delete error:", err)
        );
      }
    }

    await TeamMemberActivity.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Activity deleted successfully.",
      data: null,
    });
  } catch (error) {
    console.error("Error deleting activity:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.removeFile = async (req, res) => {
  try {
    const { activityId, fileId } = req.params;

    const activity = await TeamMemberActivity.findById(activityId);
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found.",
        data: null,
      });
    }

    if (!isAdminOrSuperAdmin(req.info.role)) {
      if (activity.teamMemberId.toString() !== req.info._id.toString()) {
        return res.status(403).json({
          success: false,
          message: "Access denied.",
          data: null,
        });
      }
    }

    const fileIndex = activity.files.findIndex(
      (f) => f._id?.toString() === fileId || f.public_id === fileId
    );
    if (fileIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "File not found on this activity.",
        data: null,
      });
    }

    const [removedFile] = activity.files.splice(fileIndex, 1);
    if (removedFile?.public_id) {
      deleteCloudinaryFiles([removedFile.public_id]).catch((err) =>
        console.error("Cloudinary file delete error:", err)
      );
    }

    await activity.save();

    return res.status(200).json({
      success: true,
      message: "File removed successfully.",
      data: activity,
    });
  } catch (error) {
    console.error("Error removing file from activity:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};

module.exports.getActivityStats = async (req, res) => {
  try {
    const { teamMemberId } = req.query;
    const filter = {};

    if (!isAdminOrSuperAdmin(req.info.role)) {
      filter.teamMemberId = new mongoose.Types.ObjectId(req.info._id);
    } else if (teamMemberId) {
      filter.teamMemberId = new mongoose.Types.ObjectId(teamMemberId);
    }

    const [total, pending, approved, rejected, needsModification] = await Promise.all([
      TeamMemberActivity.countDocuments(filter),
      TeamMemberActivity.countDocuments({ ...filter, status: "pending" }),
      TeamMemberActivity.countDocuments({ ...filter, status: "approved" }),
      TeamMemberActivity.countDocuments({ ...filter, status: "rejected" }),
      TeamMemberActivity.countDocuments({ ...filter, status: "needs_modification" }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Activity statistics fetched successfully.",
      data: {
        total,
        pending,
        approved,
        rejected,
        needsModification,
      },
    });
  } catch (error) {
    console.error("Error fetching activity stats:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      data: null,
    });
  }
};
