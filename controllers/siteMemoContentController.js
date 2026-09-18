const mongoose = require("mongoose");
const Site = require("../models/sitesModel");
const SiteMemoContent = require("../models/siteMemoContentModel");
const SiteMemoSignature = require("../models/siteMemoSignatureModel");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const addSignaturesToMemos = async (memos) => {
  const memoIds = memos.map((memo) => memo._id);
  const signatures = await SiteMemoSignature.find({ memoId: { $in: memoIds } })
    .populate("officerId", "firstName lastName emailAddress")
    .populate("siteId", "siteName")
    .sort({ signedAt: -1 });

  return memos.map((memo) => ({
    ...memo.toObject(),
    signatures: signatures.filter(
      (signature) => signature.memoId.toString() === memo._id.toString(),
    ),
  }));
};

module.exports.createMemoContent = async (req, res) => {
  try {
    const { siteId, memoContent } = req.body;

    if (!isValidId(siteId)) {
      return res.status(400).json({
        success: false,
        message: "A valid siteId is required.",
        data: null,
      });
    }

    if (typeof memoContent !== "string") {
      return res.status(400).json({
        success: false,
        message: "memoContent is required.",
        data: null,
      });
    }

    const site = await Site.findById(siteId).select("_id");
    if (!site) {
      return res.status(404).json({
        success: false,
        message: "Site not found.",
        data: null,
      });
    }

    const memo = await SiteMemoContent.create({ siteId, memoContent });

    return res.status(201).json({
      success: true,
      message: "Site memo content created successfully.",
      data: memo,
    });
  } catch (error) {
    console.error("Error saving site memo content:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getMemoContentBySite = async (req, res) => {
  try {
    const { siteId } = req.params;

    if (!isValidId(siteId)) {
      return res.status(400).json({
        success: false,
        message: "A valid siteId is required.",
        data: null,
      });
    }

    const memos = await SiteMemoContent.find({ siteId })
      .populate("siteId", "siteName")
      .sort({ createdAt: -1 });

    if (!memos.length) {
      return res.status(404).json({
        success: false,
        message: "Site memo content not found.",
        data: null,
      });
    }

    const memosWithSignatures = await addSignaturesToMemos(memos);

    return res.status(200).json({
      success: true,
      message: "Site memo content fetched successfully.",
      data: memosWithSignatures,
    });
  } catch (error) {
    console.error("Error fetching site memo content:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.getAllMemoContent = async (req, res) => {
  try {
    const memos = await SiteMemoContent.find()
      .populate("siteId", "siteName")
      .sort({ updatedAt: -1 });

    const memosWithSignatures = await addSignaturesToMemos(memos);

    return res.status(200).json({
      success: true,
      message: "Site memo content fetched successfully.",
      data: memosWithSignatures,
    });
  } catch (error) {
    console.error("Error fetching site memo content:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.signMemoContent = async (req, res) => {
  try {
    const { memoId } = req.params;
    const { signature } = req.body;
    const officerId = req.info._id;

    if (!isValidId(memoId)) {
      return res.status(400).json({
        success: false,
        message: "A valid memoId is required.",
        data: null,
      });
    }

    if (!signature || typeof signature !== "string" || !signature.trim()) {
      return res.status(400).json({
        success: false,
        message: "Signature is required.",
        data: null,
      });
    }

    const memo = await SiteMemoContent.findById(memoId);
    if (!memo) {
      return res.status(404).json({
        success: false,
        message: "Site memo content not found.",
        data: null,
      });
    }

    const savedSignature = await SiteMemoSignature.findOneAndUpdate(
      { memoId, officerId },
      {
        siteId: memo.siteId,
        signature: signature.trim(),
        isSigned: true,
        signedAt: new Date(),
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
      .populate("officerId", "firstName lastName emailAddress")
      .populate("siteId", "siteName");

    return res.status(200).json({
      success: true,
      message: "Site memo signed successfully.",
      data: savedSignature,
    });
  } catch (error) {
    console.error("Error signing site memo content:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.updateMemoContent = async (req, res) => {
  try {
    const { memoId } = req.params;
    const { memoContent } = req.body;

    if (!isValidId(memoId)) {
      return res.status(400).json({
        success: false,
        message: "A valid memoId is required.",
        data: null,
      });
    }

    if (typeof memoContent !== "string") {
      return res.status(400).json({
        success: false,
        message: "memoContent is required.",
        data: null,
      });
    }

    const memo = await SiteMemoContent.findByIdAndUpdate(
      memoId,
      { memoContent },
      { new: true, runValidators: true },
    );

    if (!memo) {
      return res.status(404).json({
        success: false,
        message: "Site memo content not found.",
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Site memo content updated successfully.",
      data: memo,
    });
  } catch (error) {
    console.error("Error updating site memo content:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};

module.exports.deleteMemoContent = async (req, res) => {
  try {
    const { memoId } = req.params;

    if (!isValidId(memoId)) {
      return res.status(400).json({
        success: false,
        message: "A valid memoId is required.",
        data: null,
      });
    }

    const memo = await SiteMemoContent.findByIdAndDelete(memoId);

    if (!memo) {
      return res.status(404).json({
        success: false,
        message: "Site memo content not found.",
        data: null,
      });
    }

    await SiteMemoSignature.deleteMany({ memoId });

    return res.status(200).json({
      success: true,
      message: "Site memo content deleted successfully.",
      data: memo,
    });
  } catch (error) {
    console.error("Error deleting site memo content:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      data: null,
    });
  }
};
