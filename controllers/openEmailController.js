const OpenEmailLeads = require("../models/openEmailsLeadsModel");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");
const { deleteNotificationsByContext } = require("../services/notificationCleanupService");
const XLSX = require("xlsx");

exports.createOpenEmailLead = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.create(req.body);

        res.status(201).json({
            success: true,
            message: "Open email lead created successfully.",
            data: openEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error creating open email lead.",
            error: error.message
        });
    }
};

exports.bulkCreateOpenEmailLeads = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "A CSV or XLSX file is required.",
        });
    }

    const senderEmail = typeof req.body.senderEmail === "string"
        ? req.body.senderEmail.trim()
        : "";
    if (!senderEmail) {
        return res.status(400).json({
            success: false,
            message: "senderEmail is required.",
        });
    }

    const normalizeHeader = (header) =>
        String(header).replace(/^\uFEFF/, "").toLowerCase().replace(/[^a-z0-9]/g, "");

    try {
        let workbook;
        try {
            workbook = XLSX.read(req.file.buffer, { type: "buffer" });
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: "Unable to parse the uploaded CSV or XLSX file.",
            });
        }

        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
            return res.status(400).json({
                success: false,
                message: "The uploaded spreadsheet does not contain any sheets.",
            });
        }

        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
            defval: "",
            raw: false,
        });
        if (!rows.length) {
            return res.status(400).json({
                success: false,
                message: "The uploaded file contains no data rows.",
            });
        }

        const headers = new Set(Object.keys(rows[0]).map(normalizeHeader));
        const nameHeader = headers.has("firstname") ? "firstname" : "name";
        const emailHeader = headers.has("receiveremail") ? "receiveremail" : "email";
        const phoneHeader = headers.has("phonenumber") ? "phonenumber" : "phone";

        if (
            !headers.has(nameHeader) ||
            !headers.has(emailHeader) ||
            !headers.has(phoneHeader)
        ) {
            return res.status(400).json({
                success: false,
                message: "The file must include name (or First Name), email (or Receiver Email), and phoneNumber columns.",
            });
        }

        const getValue = (row, normalizedHeader) => {
            const key = Object.keys(row).find(
                (header) => normalizeHeader(header) === normalizedHeader
            );
            return key === undefined ? "" : String(row[key] ?? "").trim();
        };
        const location = typeof req.body.location === "string" ? req.body.location.trim() : "";
        const industry = typeof req.body.industry === "string" ? req.body.industry.trim() : "";
        const duplicateEntries = [];
        const seenInFileEmails = new Map();
        const candidates = [];
        const invalidRows = [];

        rows.forEach((row, index) => {
            const name = getValue(row, nameHeader);
            const email = getValue(row, emailHeader);
            const phoneNumber = getValue(row, phoneHeader);

            if (!name && !email && !phoneNumber) {
                return;
            }

            if (!name || !email) {
                invalidRows.push(index + 2);
                return;
            }

            const normalizedEmail = email.toLowerCase();
            const rowNumber = index + 2;
            if (seenInFileEmails.has(normalizedEmail)) {
                duplicateEntries.push({
                    row: rowNumber,
                    email: normalizedEmail,
                    name,
                    reason: `Duplicate email within file (first seen at row ${seenInFileEmails.get(normalizedEmail)})`,
                });
                return;
            }

            seenInFileEmails.set(normalizedEmail, rowNumber);
            candidates.push({
                rowNumber,
                normalizedEmail,
                lead: {
                    name,
                    email,
                    phoneNumber,
                    senderEmail,
                    location,
                    industry,
                },
            });
        });

        if (invalidRows.length) {
            return res.status(400).json({
                success: false,
                message: "Each non-empty row must include a name and receiver email.",
                invalidRows,
            });
        }

        if (!candidates.length) {
            return res.status(400).json({
                success: false,
                message: "The uploaded file contains no valid lead rows.",
            });
        }

        const candidateEmails = candidates.map((candidate) => candidate.normalizedEmail);
        const existingLeads = await OpenEmailLeads.find({
            $expr: {
                $in: [
                    {
                        $toLower: {
                            $trim: {
                                input: { $ifNull: ["$email", ""] },
                            },
                        },
                    },
                    candidateEmails,
                ],
            },
        }).select("_id email name").lean();
        const existingLeadsByEmail = new Map(
            existingLeads.map((lead) => [String(lead.email || "").trim().toLowerCase(), lead])
        );
        const leadsToInsert = [];

        candidates.forEach((candidate) => {
            const existingLead = existingLeadsByEmail.get(candidate.normalizedEmail);
            if (existingLead) {
                duplicateEntries.push({
                    row: candidate.rowNumber,
                    email: candidate.normalizedEmail,
                    name: candidate.lead.name,
                    reason: "Email already exists in database",
                    existingRecord: {
                        _id: existingLead._id,
                        name: existingLead.name,
                    },
                });
                return;
            }
            leadsToInsert.push(candidate.lead);
        });

        const createdLeads = leadsToInsert.length
            ? await OpenEmailLeads.insertMany(leadsToInsert, { ordered: false })
            : [];
        duplicateEntries.sort((first, second) => first.row - second.row);
        return res.status(200).json({
            success: true,
            message: `File processed successfully. ${createdLeads.length} record(s) saved, ${duplicateEntries.length} duplicate(s) skipped.`,
            summary: {
                totalRowsInFile: rows.length,
                insertedCount: createdLeads.length,
                duplicateCount: duplicateEntries.length,
            },
            duplicateEntries,
            data: createdLeads,
        });
    } catch (error) {
        console.error("Error bulk creating open email leads:", error);
        return res.status(500).json({
            success: false,
            message: "Error creating open email leads.",
            error: error.message,
        });
    }
};

exports.getAllOpenEmailLeads = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;

        const filter = { isArchived: { $ne: true } };
        const { isClosed } = req.query;
        if (isClosed !== undefined && !["true", "false"].includes(isClosed)) {
            return res.status(400).json({
                success: false,
                message: "isClosed must be true or false.",
            });
        }
        if (isClosed === "true") {
            filter.isClosed = true;
        } else if (isClosed === "false") {
            filter.isClosed = { $ne: true };
        }

        const pipeline = [
            { $match: filter },
            {
                $lookup: {
                    from: "emailmessages",
                    let: { leadId: "$_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$contextId", "$$leadId"] } } },
                        { $sort: { createdAt: -1 } },
                        { $limit: 1 },
                        { $project: { direction: 1, createdAt: 1 } }
                    ],
                    as: "lastEmail"
                }
            },
            {
                $addFields: {
                    needsAttention: { $eq: [{ $arrayElemAt: ["$lastEmail.direction", 0] }, "inbound"] },
                    lastEmailDirection: { $arrayElemAt: ["$lastEmail.direction", 0] },
                    lastEmailAt: { $arrayElemAt: ["$lastEmail.createdAt", 0] }
                }
            },
            { $sort: { needsAttention: -1, createdAt: -1 } },
            {
                $lookup: {
                    from: "followupnames",
                    localField: "followUpBy",
                    foreignField: "_id",
                    as: "followUpBy",
                },
            },
            { $unwind: { path: "$followUpBy", preserveNullAndEmptyArrays: true } },
        ];

        if (page && limit) pipeline.push({ $skip: (page - 1) * limit }, { $limit: limit });

        const openEmailLeads = await OpenEmailLeads.aggregate(pipeline);
        const total = await OpenEmailLeads.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Open email leads retrieved successfully.",
            data: openEmailLeads,
            pagination: page && limit ? { total, page, limit, totalPages: Math.ceil(total / limit) } : null
        });
    } catch (error) {
        res.status(400).json({ success: false, message: "Error retrieving open email leads.", error: error.message });
    }
};

exports.getOpenEmailLeadById = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.findById(req.params.id)
            .populate("followUpBy", "name");

        if (!openEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Open email lead retrieved successfully.",
            data: openEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error retrieving open email lead.",
            error: error.message
        });
    }
};

exports.updateOpenEmailLead = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.findByIdAndUpdate(req.params.id, req.body, { new: true });

        if (!openEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Open email lead updated successfully.",
            data: openEmailLead
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error updating open email lead.",
            error: error.message
        });
    }
};

exports.deleteOpenEmailLead = async (req, res) => {
    try {
        const openEmailLead = await OpenEmailLeads.findById(req.params.id);

        if (!openEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        const [deletedEmails, deletedNotifications] = await Promise.all([
            deleteEmailThreadsByContext(openEmailLead._id, ["OpenEmail"]),
            deleteNotificationsByContext(openEmailLead._id, "OpenEmail"),
        ]);
        const deletedOpenEmailLead = await OpenEmailLeads.findByIdAndDelete(
            openEmailLead._id
        );

        if (!deletedOpenEmailLead) {
            return res.status(404).json({
                success: false,
                message: "Open email lead not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Open email lead deleted successfully.",
            data: deletedOpenEmailLead,
            ...deletedEmails,
            ...deletedNotifications,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error deleting open email lead.",
            error: error.message
        });
    }
};

exports.filterOpenEmailLeads = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { status, type, name, isArchived, isClosed } = req.query;
        const filter = {};

        if (isArchived !== undefined && !["true", "false"].includes(isArchived)) {
            return res.status(400).json({
                success: false,
                message: "isArchived must be true or false.",
            });
        }

        if (isClosed !== undefined && !["true", "false"].includes(isClosed)) {
            return res.status(400).json({
                success: false,
                message: "isClosed must be true or false.",
            });
        }

        if (isArchived === "true") {
            filter.isArchived = true;
        } else if (isArchived === "false") {
            filter.isArchived = { $ne: true };
        }

        if (isClosed === "true") {
            filter.isClosed = true;
        } else if (isClosed === "false") {
            filter.isClosed = { $ne: true };
        }

        if (status) {
            filter.status = status;
        }

        if (type) {
            filter.type = type;
        }

        if (name) {
            filter.$or = [
                { name: { $regex: name, $options: "i" } },
                { email: { $regex: name, $options: "i" } },
                { senderEmail: { $regex: name, $options: "i" } },
                { company: { $regex: name, $options: "i" } },
                { "contactPersons.name": { $regex: name, $options: "i" } },
                { "contactPersons.email": { $regex: name, $options: "i" } }
            ];
        }

        const pipeline = [
            { $match: filter },
            {
                $lookup: {
                    from: "emailmessages",
                    let: { leadId: "$_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$contextId", "$$leadId"] } } },
                        { $sort: { createdAt: -1 } },
                        { $limit: 1 },
                        { $project: { direction: 1, createdAt: 1 } }
                    ],
                    as: "lastEmail"
                }
            },
            {
                $addFields: {
                    needsAttention: { $eq: [{ $arrayElemAt: ["$lastEmail.direction", 0] }, "inbound"] },
                    lastEmailDirection: { $arrayElemAt: ["$lastEmail.direction", 0] },
                    lastEmailAt: { $arrayElemAt: ["$lastEmail.createdAt", 0] }
                }
            },
            { $sort: { needsAttention: -1, createdAt: -1 } },
            {
                $lookup: {
                    from: "followupnames",
                    localField: "followUpBy",
                    foreignField: "_id",
                    as: "followUpBy",
                },
            },
            { $unwind: { path: "$followUpBy", preserveNullAndEmptyArrays: true } },
        ];

        pipeline.push({ $skip: skip }, { $limit: limit });

        const openEmailLeads = await OpenEmailLeads.aggregate(pipeline);

        res.status(200).json({
            success: true,
            message: "Open email leads filtered successfully.",
            data: openEmailLeads,
            pagination: {
                total: await OpenEmailLeads.countDocuments(filter),
                page,
                limit
            }
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Error filtering open email leads.",
            error: error.message
        });
    }
};