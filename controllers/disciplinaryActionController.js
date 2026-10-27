const DosciplinaryAction = require('../models/disciplinaryActionReport');
const Officer = require("../models/officersModel");

const escapeRegex = (string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

module.exports.createDisciplinaryAction = async (req, res) => {
    try {
        const disciplinaryAction = new DosciplinaryAction(req.body);

        await disciplinaryAction.save();

        res.status(201).json({
            success: true,
            message: "Disciplinary action report created successfully",
            data: disciplinaryAction,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.getAllDisciplinaryActions = async (req, res) => {
    try {
        const {
            isActive,
            activeStatus,
            isPermanent,
            employmentType,
            employeeSignature,
            reportStatus,
            status,
            search,
            officerName,
            name,
            siteId,
            officerId
        } = req.query;

        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.max(1, Number.parseInt(req.query.limit, 10) || 10);
        const skip = (page - 1) * limit;

        const query = {};
        const andConditions = [];

        const activeParam = isActive ?? activeStatus;
        let activeFilter = null;
        if (typeof activeParam === "string" && activeParam.trim() && activeParam.trim().toLowerCase() !== "all") {
            const val = activeParam.trim().toLowerCase();
            if (val === "true" || val === "active") {
                activeFilter = true;
            } else if (val === "false" || val === "inactive") {
                activeFilter = false;
            }
        } else if (typeof activeParam === "boolean") {
            activeFilter = activeParam;
        }

        const permanentParam = isPermanent ?? employmentType;
        let permanentFilter = null;
        if (typeof permanentParam === "string" && permanentParam.trim() && permanentParam.trim().toLowerCase() !== "all") {
            const val = permanentParam.trim().toLowerCase();
            if (val === "true" || val === "permanent") {
                permanentFilter = true;
            } else if (val === "false" || val === "temporary" || val === "probation") {
                permanentFilter = false;
            }
        } else if (typeof permanentParam === "boolean") {
            permanentFilter = permanentParam;
        }

        const searchKeyword = search || officerName || name;
        let searchRegex = null;
        let words = [];
        if (typeof searchKeyword === "string" && searchKeyword.trim()) {
            const trimmed = searchKeyword.trim();
            searchRegex = new RegExp(escapeRegex(trimmed), "i");
            words = trimmed.split(/\s+/).filter(Boolean);
        }

        const officerCriteria = {};
        if (activeFilter !== null) {
            officerCriteria.isActive = activeFilter;
        }
        if (permanentFilter !== null) {
            officerCriteria.isPermanent = permanentFilter;
        }

        const hasOfficerFilter = Object.keys(officerCriteria).length > 0;

        if (hasOfficerFilter || searchRegex) {
            if (searchRegex) {
                const officerNameOr = [
                    { firstName: searchRegex },
                    { lastName: searchRegex },
                    { userName: searchRegex },
                ];
                if (words.length > 1) {
                    officerNameOr.push({
                        $and: words.map((word) => {
                            const wordRegex = new RegExp(escapeRegex(word), "i");
                            return {
                                $or: [{ firstName: wordRegex }, { lastName: wordRegex }],
                            };
                        }),
                    });
                }

                if (hasOfficerFilter) {
                    const [eligibleOfficers, nameMatchingOfficers] = await Promise.all([
                        Officer.find(officerCriteria).select("_id"),
                        Officer.find({ ...officerCriteria, $or: officerNameOr }).select("_id"),
                    ]);

                    const eligibleOfficerIds = eligibleOfficers.map((o) => o._id);
                    const nameMatchingOfficerIds = nameMatchingOfficers.map((o) => o._id);

                    andConditions.push({
                        $and: [
                            { officerId: { $in: eligibleOfficerIds } },
                            {
                                $or: [
                                    { employeeName: searchRegex },
                                    { officerId: { $in: nameMatchingOfficerIds } }
                                ]
                            }
                        ]
                    });
                } else {
                    const nameMatchingOfficers = await Officer.find({ $or: officerNameOr }).select("_id");
                    const nameMatchingOfficerIds = nameMatchingOfficers.map((o) => o._id);

                    andConditions.push({
                        $or: [
                            { employeeName: searchRegex },
                            { officerId: { $in: nameMatchingOfficerIds } }
                        ]
                    });
                }
            } else {
                const eligibleOfficers = await Officer.find(officerCriteria).select("_id");
                const eligibleOfficerIds = eligibleOfficers.map((o) => o._id);
                andConditions.push({ officerId: { $in: eligibleOfficerIds } });
            }
        }

        const reportStatusParam = employeeSignature || reportStatus || status;
        if (typeof reportStatusParam === "string" && reportStatusParam.trim()) {
            const lowerStatus = reportStatusParam.trim().toLowerCase();
            if (lowerStatus !== "all") {
                if (lowerStatus === "signed") {
                    andConditions.push({
                        employeeSignature: { $exists: true, $ne: null, $ne: "" },
                        $or: [
                            { "employeeSignature.name": { $exists: true, $nin: [null, ""] } },
                            { employeeSignature: { $type: "string", $nin: [null, ""] } }
                        ]
                    });
                } else if (lowerStatus === "pending" || lowerStatus === "panding" || lowerStatus === "unsigned") {
                    andConditions.push({
                        $or: [
                            { employeeSignature: { $exists: false } },
                            { employeeSignature: null },
                            { employeeSignature: "" },
                            { "employeeSignature.name": { $exists: false } },
                            { "employeeSignature.name": null },
                            { "employeeSignature.name": "" }
                        ]
                    });
                }
            }
        }

        if (officerId) {
            andConditions.push({ officerId });
        }
        if (siteId) {
            andConditions.push({ siteId });
        }

        if (andConditions.length > 0) {
            query.$and = andConditions;
        }

        const [disciplinaryActions, total] = await Promise.all([
            DosciplinaryAction.find(query)
                .populate('officerId', 'firstName lastName isActive isPermanent')
                .populate('siteId', 'siteName')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            DosciplinaryAction.countDocuments(query)
        ]);

        const formattedActions = disciplinaryActions.map((action) => {
            const isSigned = !!(
                action.employeeSignature &&
                ((typeof action.employeeSignature === "string" && action.employeeSignature.trim()) ||
                    (action.employeeSignature.name && typeof action.employeeSignature.name === "string" && action.employeeSignature.name.trim()))
            );
            return {
                ...action,
                status: isSigned ? "signed" : "pending",
                reportStatus: isSigned ? "signed" : "pending",
            };
        });

        res.status(200).json({
            success: true,
            message: 'Disciplinary action reports retrieved successfully',
            data: formattedActions,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            totalCount: total,
            count: total
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};

module.exports.getDisciplinaryActionById = async (req, res) => {
    try {
        const disciplinaryAction = await DosciplinaryAction.findById(req.params.id)
            .populate('officerId', 'firstName lastName isActive isPermanent')
            .populate('siteId', 'siteName');

        if (!disciplinaryAction) {
            return res.status(404).json({ success: false, message: 'Disciplinary action report not found', data: null });
        }

        res.status(200).json({ success: true, message: 'Disciplinary action report retrieved successfully', data: disciplinaryAction });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};

module.exports.updateDisciplinaryAction = async (req, res) => {
    try {
        const disciplinaryAction = await DosciplinaryAction.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        )
            .populate("officerId", "firstName lastName")
            .populate("siteId", "siteName");

        if (!disciplinaryAction) {
            return res.status(404).json({
                success: false,
                message: "Disciplinary action report not found",
                data: null,
            });
        }

        res.status(200).json({
            success: true,
            message: "Disciplinary action report updated successfully",
            data: disciplinaryAction,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
            data: null,
        });
    }
};

module.exports.deleteDisciplinaryAction = async (req, res) => {
    try {
        const disciplinaryAction = await DosciplinaryAction.findByIdAndDelete(req.params.id);

        if (!disciplinaryAction) {
            return res.status(404).json({ success: false, message: 'Disciplinary action report not found', data: null });
        }

        res.status(200).json({ success: true, message: 'Disciplinary action report deleted successfully', data: disciplinaryAction });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};

module.exports.getDisciplinaryActionsByOfficerId = async (req, res) => {
    try {
        const disciplinaryActions = await DosciplinaryAction.find({ officerId: req.params.officerId })
            .populate('officerId', 'firstName lastName emailAddress phoneNumber')
            .populate('siteId', 'siteName')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, message: 'Disciplinary action reports retrieved successfully', data: disciplinaryActions });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message, data: null });
    }
};