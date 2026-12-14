const mongoose = require("mongoose");
const Keyword = require("../models/keywordModel");

module.exports.createKeywords = async (req, res) => {
  try {
    const { keywords } = req.body || {};
    if (!Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one keyword in the keywords array.",
        data: null,
      });
    }

    const names = keywords.map((keyword) =>
      typeof keyword === "string" ? keyword.trim() : ""
    );
    if (names.some((name) => !name)) {
      return res.status(400).json({
        success: false,
        message: "Each keyword must be a non-empty string.",
        data: null,
      });
    }

    const createdKeywords = await Keyword.insertMany(
      names.map((name) => ({ name }))
    );

    return res.status(201).json({
      success: true,
      message: "Keywords created successfully.",
      count: createdKeywords.length,
      data: createdKeywords,
    });
  } catch (error) {
    console.error("Error creating keywords:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getAllKeywords = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    const [keywords, total] = await Promise.all([
      Keyword.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Keyword.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Keywords retrieved successfully.",
      count: total,
      data: keywords,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error retrieving keywords:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getKeywordById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid keyword ID is required.",
        data: null,
      });
    }

    const keyword = await Keyword.findById(id);
    if (!keyword) {
      return res.status(404).json({
        success: false,
        message: "Keyword not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Keyword retrieved successfully.",
      data: keyword,
    });
  } catch (error) {
    console.error("Error retrieving keyword:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.updateKeyword = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid keyword ID is required.",
        data: null,
      });
    }

    const { name } = req.body || {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "A non-empty keyword name is required.",
        data: null,
      });
    }

    const updatedKeyword = await Keyword.findByIdAndUpdate(
      id,
      { name: name.trim() },
      { new: true, runValidators: true }
    );

    if (!updatedKeyword) {
      return res.status(404).json({
        success: false,
        message: "Keyword not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Keyword updated successfully.",
      data: updatedKeyword,
    });
  } catch (error) {
    console.error("Error updating keyword:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.deleteKeyword = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid keyword ID is required.",
        data: null,
      });
    }

    const deletedKeyword = await Keyword.findByIdAndDelete(id);
    if (!deletedKeyword) {
      return res.status(404).json({
        success: false,
        message: "Keyword not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Keyword deleted successfully.",
      data: deletedKeyword,
    });
  } catch (error) {
    console.error("Error deleting keyword:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};
