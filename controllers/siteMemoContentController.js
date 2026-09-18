const mongoose = require("mongoose");
const Site = require("../models/sitesModel");
const SiteMemoContent = require("../models/siteMemoContentModel");
const SiteMemoSignature = require("../models/siteMemoSignatureModel");
const Schedule = require("../models/scheduleModel");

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
    const memos = await Schedule.aggregate([
      {
        $lookup: {
          from: "sitememocontents",
          let: { scheduleSiteId: "$siteId" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$siteId", "$$scheduleSiteId"] },
                memoContent: { $regex: /\S/ },
              },
            },
          ],
          as: "memoContent",
        },
      },
      { $unwind: "$memoContent" },
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site",
        },
      },
      { $unwind: "$site" },
      {
        $lookup: {
          from: "officers",
          localField: "officerId",
          foreignField: "_id",
          as: "officer",
        },
      },
      { $unwind: "$officer" },
      {
        $lookup: {
          from: "sitememosignatures",
          let: {
            memoId: "$memoContent._id",
            officerId: "$officerId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$memoId", "$$memoId"] },
                    { $eq: ["$officerId", "$$officerId"] },
                  ],
                },
              },
            },
            { $sort: { signedAt: -1 } },
            { $limit: 1 },
          ],
          as: "signature",
        },
      },
      {
        $group: {
          _id: {
            memoId: "$memoContent._id",
            officerId: "$officerId",
            siteId: "$siteId",
          },
          memoId: { $first: "$memoContent._id" },
          memoContent: { $first: "$memoContent.memoContent" },
          officerId: { $first: "$officer._id" },
          officerFirstName: { $first: "$officer.firstName" },
          officerLastName: { $first: "$officer.lastName" },
          officerEmail: { $first: "$officer.emailAddress" },
          siteId: { $first: "$site._id" },
          siteName: { $first: "$site.siteName" },
          signature: { $first: { $arrayElemAt: ["$signature", 0] } },
        },
      },
      {
        $project: {
          _id: 0,
          memoId: 1,
          memoContent: 1,
          officerId: 1,
          officerFirstName: 1,
          officerLastName: 1,
          officerEmail: 1,
          siteId: 1,
          siteName: 1,
          signature: 1,
          isSigned: {
            $and: [
              { $ne: ["$signature", null] },
              { $eq: ["$signature.isSigned", true] },
              { $ne: ["$signature.signature", null] },
              { $ne: ["$signature.signature", ""] },
            ],
          },
        },
      },
      { $sort: { siteName: 1, officerFirstName: 1, officerLastName: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      message: "Site memo content fetched successfully.",
      data: memos,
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

module.exports.getOfficersWithMemoContent = async (req, res) => {
  try {
    const { siteId, isSigned, officerName } = req.query;
    const page = parseInt(req.query.page, 10);
    const limit = parseInt(req.query.limit, 10);
    const hasPagination = Number.isInteger(page) && Number.isInteger(limit) && page > 0 && limit > 0;
    const matchStage = {};

    if (siteId && siteId !== "all") {
      if (!isValidId(siteId)) {
        return res.status(400).json({
          success: false,
          message: "A valid siteId is required.",
          data: null,
        });
      }
      matchStage.siteId = new mongoose.Types.ObjectId(siteId);
    }

    const signedFilter =
      isSigned !== undefined && isSigned !== "" && isSigned !== "all"
        ? isSigned === "true"
        : null;

    const pipeline = [
      ...(Object.keys(matchStage).length ? [{ $match: matchStage }] : []),
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site",
        },
      },
      { $unwind: "$site" },
      {
        $lookup: {
          from: "officers",
          localField: "officerId",
          foreignField: "_id",
          as: "officer",
        },
      },
      { $unwind: "$officer" },
      ...(officerName && officerName.trim()
        ? [{
            $match: {
              $or: [
                { "officer.firstName": { $regex: officerName.trim(), $options: "i" } },
                { "officer.lastName": { $regex: officerName.trim(), $options: "i" } },
                {
                  $expr: {
                    $regexMatch: {
                      input: { $concat: ["$officer.firstName", " ", "$officer.lastName"] },
                      regex: officerName.trim(),
                      options: "i",
                    },
                  },
                },
              ],
            },
          }]
        : []),
      {
        $lookup: {
          from: "sitememocontents",
          let: { currentSiteId: "$siteId" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$siteId", "$$currentSiteId"] },
                memoContent: { $regex: /\S/ },
              },
            },
          ],
          as: "memoContents",
        },
      },
      { $unwind: "$memoContents" },
      {
        $lookup: {
          from: "sitememosignatures",
          let: {
            memoId: "$memoContents._id",
            officerId: "$officerId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$memoId", "$$memoId"] },
                    { $eq: ["$officerId", "$$officerId"] },
                  ],
                },
                isSigned: true,
                signature: { $regex: /\S/ },
              },
            },
            { $limit: 1 },
          ],
          as: "signature",
        },
      },
      {
        $addFields: {
          isSigned: { $gt: [{ $size: "$signature" }, 0] },
        },
      },
      ...(signedFilter !== null ? [{ $match: { isSigned: signedFilter } }] : []),
      {
        $group: {
          _id: {
            officerId: "$officerId",
            siteId: "$siteId",
            memoId: "$memoContents._id",
          },
          officer: { $first: "$officer" },
          site: { $first: "$site" },
          memoContent: { $first: "$memoContents.memoContent" },
          memoId: { $first: "$memoContents._id" },
          isSigned: { $first: "$isSigned" },
          signature: { $first: { $arrayElemAt: ["$signature", 0] } },
        },
      },
      {
        $project: {
          _id: 0,
          memoId: 1,
          memoContent: 1,
          officerId: "$officer._id",
          officerFirstName: "$officer.firstName",
          officerLastName: "$officer.lastName",
          officerEmail: "$officer.emailAddress",
          siteId: "$site._id",
          siteName: "$site.siteName",
          isSigned: 1,
          signature: 1,
        },
      },
    ];

    const paginatedPipeline = hasPagination
      ? [...pipeline, { $sort: { officerFirstName: 1, officerLastName: 1 } }, { $skip: (page - 1) * limit }, { $limit: limit }]
      : [...pipeline, { $sort: { officerFirstName: 1, officerLastName: 1 } }];

    const [data, totalResult] = await Promise.all([
      Schedule.aggregate(paginatedPipeline),
      Schedule.aggregate([...pipeline, { $count: "total" }]),
    ]);
    const total = totalResult[0]?.total || 0;

    return res.status(200).json({
      success: true,
      message: "Officers with memo content fetched successfully.",
      data,
      pagination: hasPagination
        ? { page, limit, total, totalPages: Math.ceil(total / limit) }
        : null,
    });
  } catch (error) {
    console.error("getOfficersWithMemoContent Error:", error);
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
