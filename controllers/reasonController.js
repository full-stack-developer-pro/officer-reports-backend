const mongoose = require("mongoose");
const Reason = require("../models/reasonModel");

module.exports.createReasons = async (req, res) => {
  try {
    const { reasons } = req.body || {};
    if (!Array.isArray(reasons) || reasons.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one reason in the reasons array.",
        data: null,
      });
    }

    const names = reasons.map((reason) =>
      typeof reason === "string" ? reason.trim() : ""
    );
    if (names.some((name) => !name)) {
      return res.status(400).json({
        success: false,
        message: "Each reason must be a non-empty string.",
        data: null,
      });
    }

    const createdReasons = await Reason.insertMany(
      names.map((name) => ({ name }))
    );

    return res.status(201).json({
      success: true,
      message: "Reasons created successfully.",
      count: createdReasons.length,
      data: createdReasons,
    });
  } catch (error) {
    console.error("Error creating reasons:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getAllReasons = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    const [reasons, total] = await Promise.all([
      Reason.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Reason.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Reasons retrieved successfully.",
      count: total,
      data: reasons,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error retrieving reasons:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getReasonById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid reason ID is required.",
        data: null,
      });
    }

    const reason = await Reason.findById(id);
    if (!reason) {
      return res.status(404).json({
        success: false,
        message: "Reason not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reason retrieved successfully.",
      data: reason,
    });
  } catch (error) {
    console.error("Error retrieving reason:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.updateReason = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid reason ID is required.",
        data: null,
      });
    }

    const { name } = req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "A non-empty reason name is required.",
        data: null,
      });
    }

    const updatedReason = await Reason.findByIdAndUpdate(
      id,
      { name: name.trim() },
      { new: true, runValidators: true }
    );

    if (!updatedReason) {
      return res.status(404).json({
        success: false,
        message: "Reason not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reason updated successfully.",
      data: updatedReason,
    });
  } catch (error) {
    console.error("Error updating reason:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.deleteReason = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid reason ID is required.",
        data: null,
      });
    }

    const deletedReason = await Reason.findByIdAndDelete(id);
    if (!deletedReason) {
      return res.status(404).json({
        success: false,
        message: "Reason not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reason deleted successfully.",
      data: deletedReason,
    });
  } catch (error) {
    console.error("Error deleting reason:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};
