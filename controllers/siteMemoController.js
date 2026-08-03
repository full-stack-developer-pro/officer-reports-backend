const SiteMemo = require("../models/siteMemoModel");
const mongoose = require("mongoose");
const Schedule = require("../models/scheduleModel");

exports.createSiteMemo = async (req, res) => {
  try {
    const { siteId, isSigned, signature } = req.body;
    const officerId = req.info._id;

    const newSiteMemo = new SiteMemo({
      siteId,
      officerId,
      isSigned: isSigned,
      signature: signature,
    });

    const savedSiteMemo = await newSiteMemo.save();

    res.status(201).json({
      success: true,
      message: "Site memo created successfully",
      data: savedSiteMemo,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      error,
    });
  }
};

exports.getSiteMemos = async (req, res) => {
  try {
    const siteMemos = await SiteMemo.find()
      .populate("siteId", "siteName")
      .populate("officerId", "firstName lastName")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Site memos retrieved successfully.",
      data: siteMemos,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      error,
    });
  }
};

exports.getSiteMemoBySiteId = async (req, res) => {
  try {
    const { siteId } = req.params;
    const officerId = req.info._id;

    const siteMemo = await SiteMemo.findOne({ siteId, officerId });

    if (!siteMemo) {
      return res.status(404).json({
        success: false,
        message: "Site memo not found.",
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: "Site memo retrieved successfully.",
      data: siteMemo,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error.",
      error,
    });
  }
};

module.exports.getOfficersWithSiteMemo = async (req, res) => {
  try {
    const routeSiteId = req.params.siteId;
    const querySiteId = req.query.siteId;
    const effectiveSiteId = routeSiteId || querySiteId;
    const { isSigned, officerName, siteId } = req.query;
    const page = parseInt(req.query.page, 10);
    const limit = parseInt(req.query.limit, 10);

    const hasPagination = Number.isInteger(page) && Number.isInteger(limit) && page > 0 && limit > 0;
    const skip = hasPagination ? (page - 1) * limit : 0;

    const signedFilter =
      isSigned !== undefined && isSigned !== "" && isSigned !== "all"
        ? isSigned === "true"
        : null;

    const matchStage = {};
    if (effectiveSiteId && effectiveSiteId !== "all") {
      matchStage.siteId = new mongoose.Types.ObjectId(effectiveSiteId);
    }
    if (siteId && siteId !== "all") {
      matchStage.siteId = new mongoose.Types.ObjectId(siteId);
    }

    const basePipeline = [
      ...(Object.keys(matchStage).length > 0 ? [{ $match: matchStage }] : []),
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site",
        },
      },
      {
        $unwind: "$site",
      },
      {
        $match: {
          "site.memoContent": {
            $exists: true,
            $ne: "",
          },
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "officerId",
          foreignField: "_id",
          as: "officer",
        },
      },
      {
        $unwind: "$officer",
      },
      ...(officerName && officerName.trim()
        ? [
            {
              $match: {
                $or: [
                  {
                    "officer.firstName": {
                      $regex: officerName.trim(),
                      $options: "i",
                    },
                  },
                  {
                    "officer.lastName": {
                      $regex: officerName.trim(),
                      $options: "i",
                    },
                  },
                  {
                    $expr: {
                      $regexMatch: {
                        input: {
                          $concat: [
                            "$officer.firstName",
                            " ",
                            "$officer.lastName",
                          ],
                        },
                        regex: officerName.trim(),
                        options: "i",
                      },
                    },
                  },
                ],
              },
            },
          ]
        : []),
      {
        $lookup: {
          from: "sitememos",
          let: {
            officerId: "$officerId",
            siteId: "$siteId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$officerId", "$$officerId"] },
                    { $eq: ["$siteId", "$$siteId"] },
                  ],
                },
              },
            },
          ],
          as: "siteMemo",
        },
      },
      {
        $unwind: {
          path: "$siteMemo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          finalIsSigned: {
            $ifNull: ["$siteMemo.isSigned", false],
          },
        },
      },
      ...(signedFilter !== null
        ? [
            {
              $match: {
                finalIsSigned: signedFilter,
              },
            },
          ]
        : []),
      {
        $group: {
          _id: {
            officerId: "$officer._id",
            siteId: "$site._id",
          },
          officer: { $first: "$officer" },
          site: { $first: "$site" },
          siteMemo: { $first: "$siteMemo" },
          finalIsSigned: { $first: "$finalIsSigned" },
        },
      },
      {
        $project: {
          _id: 0,
          officerId: "$officer._id",
          officerFirstName: "$officer.firstName",
          officerLastName: "$officer.lastName",
          officerEmail: "$officer.emailAddress",
          siteId: "$site._id",
          siteName: "$site.siteName",
          memoContent: "$site.memoContent",
          signature: "$siteMemo.signature",
          isSigned: "$finalIsSigned",
          createdAt: "$siteMemo.createdAt",
        },
      },
    ];

    const paginatedPipeline = hasPagination
      ? [
          ...basePipeline,
          { $sort: { createdAt: -1, officerFirstName: 1, officerLastName: 1 } },
          { $skip: skip },
          { $limit: limit },
        ]
      : [...basePipeline, { $sort: { createdAt: -1, officerFirstName: 1, officerLastName: 1 } }];

    const [schedules, totalResult] = await Promise.all([
      Schedule.aggregate(paginatedPipeline),
      Schedule.aggregate([...basePipeline, { $count: "total" }]),
    ]);

    const total = totalResult[0]?.total || 0;

    return res.status(200).json({
      success: true,
      message: "Officers with site memo fetched successfully.",
      data: schedules,
      pagination: hasPagination
        ? {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          }
        : null,
    });
  } catch (error) {
    console.log("getOfficersWithSiteMemo Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
      data: null,
    });
  }
};
