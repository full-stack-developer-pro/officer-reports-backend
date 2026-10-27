const EmployeeSeparationReport = require("../models/employeeSeparationModel");
const Officer = require("../models/officersModel");
const Site = require("../models/sitesModel");

const escapeRegex = (string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

module.exports.createSeparationReport = async (req, res) => {
    try {
        const separationReport = new EmployeeSeparationReport(req.body);
        await separationReport.save();
        res.status(201).json({ success: true, message: "Employee separation report created successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.getAllSeparationReports = async (req, res) => {
    try {
        const { search, status, employeeSignature, siteId, userId, officerId } = req.query;

        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.max(1, Number.parseInt(req.query.limit, 10) || 10);
        const skip = (page - 1) * limit;

        const query = {};
        const andConditions = [];

        const statusValue = status || employeeSignature;
        if (typeof statusValue === "string" && statusValue.trim()) {
            const lowerStatus = statusValue.trim().toLowerCase();

            if (lowerStatus === "signed") {
                andConditions.push({
                    employeeSignature: { $exists: true, $nin: [null, ""] }
                });
            } else if (lowerStatus === "pending" || lowerStatus === "panding" || lowerStatus === "unsigned") {
                andConditions.push({
                    $or: [
                        { employeeSignature: { $exists: false } },
                        { employeeSignature: null },
                        { employeeSignature: "" }
                    ]
                });
            }
        }

        if (siteId) {
            andConditions.push({ siteId });
        }

        const targetUserId = userId || officerId;
        if (targetUserId) {
            andConditions.push({ userId: targetUserId });
        }

        if (typeof search === "string" && search.trim()) {
            const trimmedSearch = search.trim();
            const searchRegex = new RegExp(escapeRegex(trimmedSearch), "i");
            const words = trimmedSearch.split(/\s+/).filter(Boolean);

            const officerOr = [
                { firstName: searchRegex },
                { lastName: searchRegex },
                { emailAddress: searchRegex },
                { userName: searchRegex },
            ];
            if (words.length > 1) {
                officerOr.push({
                    $and: words.map((word) => {
                        const wordRegex = new RegExp(escapeRegex(word), "i");
                        return {
                            $or: [{ firstName: wordRegex }, { lastName: wordRegex }],
                        };
                    }),
                });
            }

            const [matchingOfficers, matchingSites] = await Promise.all([
                Officer.find({ $or: officerOr }).select("_id"),
                Site.find({ siteName: searchRegex }).select("_id"),
            ]);

            const officerIds = matchingOfficers.map((o) => o._id);
            const siteIds = matchingSites.map((s) => s._id);

            const searchOrConditions = [
                { employeeName: searchRegex },
                { otherReason: searchRegex },
                { detailsComments: searchRegex },
                { typeOfSeparation: searchRegex },
            ];

            if (officerIds.length > 0) {
                searchOrConditions.push({ userId: { $in: officerIds } });
            }
            if (siteIds.length > 0) {
                searchOrConditions.push({ siteId: { $in: siteIds } });
            }

            andConditions.push({ $or: searchOrConditions });
        }

        if (andConditions.length > 0) {
            query.$and = andConditions;
        }

        const [rawSeparationReports, total] = await Promise.all([
            EmployeeSeparationReport.find(query)
                .populate("userId", "firstName lastName")
                .populate("siteId", "siteName")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            EmployeeSeparationReport.countDocuments(query),
        ]);

        const separationReports = rawSeparationReports.map((report) => ({
            ...report,
            status: (report.employeeSignature && report.employeeSignature.trim()) ? "signed" : "pending",
        }));

        res.status(200).json({
            success: true,
            message: "Separation reports retrieved successfully",
            data: separationReports,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
            totalCount: total,
            count: total,
        });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.getSeparationReportById = async (req, res) => {
    try {
        const separationReport = await EmployeeSeparationReport.findById(req.params.id)
            .populate('userId', 'firstName lastName')
            .populate('siteId', 'siteName');
        if (!separationReport) {
            return res.status(404).json({ success: false, message: "Separation report not found", data: null });
        }
        res.status(200).json({ success: true, message: "Separation report retrieved successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.updateSeparationReport = async (req, res) => {
    try {
        const separationReport = await EmployeeSeparationReport.findByIdAndUpdate(req.params.id, req.body, { new: true })

        if (!separationReport) {
            return res.status(404).json({ success: false, message: "Separation report not found", data: null });
        }

        res.status(200).json({ success: true, message: "Separation report updated successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.deleteSeparationReport = async (req, res) => {
    try {
        const separationReport = await EmployeeSeparationReport.findByIdAndDelete(req.params.id);
        if (!separationReport) {
            return res.status(404).json({ success: false, message: "Separation report not found", data: null });
        }

        res.status(200).json({ success: true, message: "Separation report deleted successfully", data: separationReport });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};

module.exports.getByUserId = async (req, res) => {
    try {
        const separationReports = await EmployeeSeparationReport.find({ userId: req.params.userId })
            .populate('userId', 'firstName lastName')
            .populate('siteId', 'siteName')
            .sort({ createdAt: -1 });
        res.status(200).json({ success: true, message: "Separation reports retrieved successfully", data: separationReports });
    } catch (error) {
        res.status(400).json({ success: false, message: "Internal server error", data: null, error: error.message });
    }
};