const UploadedLead = require("../models/uploadedLeadsModel");
const XLSX = require("xlsx");
const fs = require("fs");
const axios = require("axios");

// Helper: Normalize key by stripping non-alphanumeric characters and lowercase
const normalizeKey = (key) =>
    key ? key.toString().toLowerCase().replace(/[^a-z0-9]/g, "") : "";

// Exact 37 expected column headers from the screenshots
const EXPECTED_FILE_KEYS = [
    "First Name",
    "Last Name",
    "Title",
    "Company Name",
    "Company Name for Emails",
    "Email",
    "quality",
    "result",
    "free",
    "role",
    "Email Status",
    "millionverifier quality",
    "millionverifier result",
    "Primary Email Source",
    "Primary Email Verification Source",
    "Seniority",
    "Departments",
    "Sub Departments",
    "# Employees",
    "Industry",
    "Keywords",
    "Person Linkedin Url",
    "Website",
    "Company Linkedin Url",
    "Facebook Url",
    "Twitter Url",
    "Address",
    "City",
    "State",
    "Country",
    "Company Address",
    "Company City",
    "Company State",
    "Company Country",
    "Company Phone",
    "Technologies",
    "Annual Revenue",
];

// Strict key mappings matching only the 37 screenshot keys and their direct camelCase / normalized variants
const keyMappings = {
    // 1. First Name
    firstname: "firstName",

    // 2. Last Name
    lastname: "lastName",

    // 3. Title
    title: "title",

    // 4. Company Name
    companyname: "companyName",

    // 5. Company Name for Emails (and screenshot truncated form)
    companynameforemails: "companyNameForEmails",
    companynameforemail: "companyNameForEmails",
    companynamefore: "companyNameForEmails",

    // 6. Email
    email: "email",
    emailaddress: "email",

    // 7. quality
    quality: "quality",

    // 8. result
    result: "result",

    // 9. free
    free: "free",

    // 10. role
    role: "role",

    // 11. Email Status
    emailstatus: "emailStatus",

    // 12. millionverifier quality
    millionverifierquality: "millionverifierQuality",

    // 13. millionverifier result
    millionverifierresult: "millionverifierResult",

    // 14. Primary Email Source
    primaryemailsource: "primaryEmailSource",

    // 15. Primary Email Verification Source (and variations)
    primaryemailverificationsource: "primaryEmailVerificationSource",
    primaryemailverifier: "primaryEmailVerificationSource",
    primaryemailverifi: "primaryEmailVerificationSource",
    primaryemailverification: "primaryEmailVerificationSource",

    // 16. Seniority
    seniority: "seniority",

    // 17. Departments
    departments: "departments",

    // 18. Sub Departments
    subdepartments: "subDepartments",

    // 19. # Employees
    employees: "employees",
    numberofemployees: "employees",

    // 20. Industry
    industry: "industry",

    // 21. Keywords
    keywords: "keywords",

    // 22. Person Linkedin Url
    personlinkedinurl: "personLinkedinUrl",

    // 23. Website
    website: "website",

    // 24. Company Linkedin Url
    companylinkedinurl: "companyLinkedinUrl",

    // 25. Facebook Url
    facebookurl: "facebookUrl",

    // 26. Twitter Url
    twitterurl: "twitterUrl",

    // 27. Address
    address: "address",

    // 28. City
    city: "city",

    // 29. State
    state: "state",

    // 30. Country
    country: "country",

    // 31. Company Address
    companyaddress: "companyAddress",

    // 32. Company City
    companycity: "companyCity",

    // 33. Company State
    companystate: "companyState",

    // 34. Company Country
    companycountry: "companyCountry",

    // 35. Company Phone
    companyphone: "companyPhone",

    // 36. Technologies
    technologies: "technologies",

    // 37. Annual Revenue
    annualrevenue: "annualRevenue",
};

/**
 * Maps a raw spreadsheet row object to standard schema fields
 */
const mapRowToSchema = (rawRow) => {
    const result = {
        firstName: "",
        lastName: "",
        title: "",
        companyName: "",
        companyNameForEmails: "",
        email: "",
        quality: "",
        result: "",
        free: "",
        role: "",
        emailStatus: "",
        millionverifierQuality: "",
        millionverifierResult: "",
        primaryEmailSource: "",
        primaryEmailVerificationSource: "",
        primaryEmailVerifier: "",
        seniority: "",
        departments: "",
        subDepartments: "",
        employees: "",
        industry: "",
        keywords: "",
        personLinkedinUrl: "",
        website: "",
        companyLinkedinUrl: "",
        facebookUrl: "",
        twitterUrl: "",
        address: "",
        city: "",
        state: "",
        country: "",
        companyAddress: "",
        companyCity: "",
        companyState: "",
        companyCountry: "",
        companyPhone: "",
        technologies: "",
        annualRevenue: "",
    };

    for (const [rawKey, rawValue] of Object.entries(rawRow)) {
        if (rawValue === undefined || rawValue === null) continue;

        const valStr = String(rawValue).trim();
        const normalized = normalizeKey(rawKey);

        if (keyMappings[normalized]) {
            const schemaProp = keyMappings[normalized];
            result[schemaProp] = valStr;
        } else if (result.hasOwnProperty(rawKey)) {
            // In case field is already in camelCase
            result[rawKey] = valStr;
        }
    }

    // Keep primaryEmailVerificationSource and primaryEmailVerifier synchronized
    if (result.primaryEmailVerificationSource && !result.primaryEmailVerifier) {
        result.primaryEmailVerifier = result.primaryEmailVerificationSource;
    } else if (result.primaryEmailVerifier && !result.primaryEmailVerificationSource) {
        result.primaryEmailVerificationSource = result.primaryEmailVerifier;
    }

    return result;
};

/**
 * Checks if a row is completely blank
 */
const isRowEmpty = (row) => {
    if (!row || typeof row !== "object") return true;
    return Object.values(row).every(
        (val) => val === null || val === undefined || String(val).trim() === ""
    );
};

/**
 * Upload and save leads from CSV or XLSX file
 * - Rejects and reports duplicate email addresses
 * - Auto-generates sequential `count` numbers (1, 2, 3...)
 * - Creates a separate document for each valid row
 * - Returns duplicate entries at the end of the response
 */
exports.uploadLeads = async (req, res) => {
    try {
        let rawRows = null;
        let originalFileName = "";

        // 1. Extract file buffer or JSON array
        const file = req.file || (req.files && req.files.length > 0 ? req.files[0] : null);

        if (file) {
            originalFileName = file.originalname || "uploaded_file";
            let buffer = null;

            if (file.buffer) {
                buffer = file.buffer;
            } else if (file.path) {
                if (file.path.startsWith("http")) {
                    const response = await axios.get(file.path, { responseType: "arraybuffer" });
                    buffer = Buffer.from(response.data);
                } else if (fs.existsSync(file.path)) {
                    buffer = fs.readFileSync(file.path);
                }
            }

            if (!buffer) {
                return res.status(400).json({
                    success: false,
                    message: "Unable to read uploaded file buffer.",
                });
            }

            // Parse CSV or XLSX buffer using xlsx library
            const workbook = XLSX.read(buffer, { type: "buffer" });
            const sheetName = workbook.SheetNames[0];
            if (!sheetName) {
                return res.status(400).json({
                    success: false,
                    message: "The uploaded spreadsheet does not contain any sheets.",
                });
            }

            const worksheet = workbook.Sheets[sheetName];
            rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
        } else if (req.body && (req.body.data || req.body.leads || Array.isArray(req.body))) {
            rawRows = Array.isArray(req.body.data)
                ? req.body.data
                : Array.isArray(req.body.leads)
                ? req.body.leads
                : Array.isArray(req.body)
                ? req.body
                : null;
            originalFileName = req.body.fileName || "json_payload";
        }

        if (!rawRows || !Array.isArray(rawRows)) {
            return res.status(400).json({
                success: false,
                message: "No spreadsheet file (CSV/XLSX) or data array provided in request.",
            });
        }

        if (rawRows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "The uploaded file contains no data rows.",
            });
        }

        // 2. Validate all column key names: Check if any key name does not match
        const presentKeysSet = new Set();
        rawRows.forEach((row) => {
            if (row && typeof row === "object") {
                Object.keys(row).forEach((k) => {
                    const trimmed = String(k).trim();
                    // Ignore internal empty-cell artifacts produced by Excel (e.g. __EMPTY)
                    if (trimmed && !trimmed.startsWith("__EMPTY")) {
                        presentKeysSet.add(trimmed);
                    }
                });
            }
        });

        const presentKeys = Array.from(presentKeysSet);
        const unmatchedKeys = [];
        const matchedSchemaFields = new Set();

        presentKeys.forEach((key) => {
            const norm = normalizeKey(key);
            if (keyMappings[norm]) {
                matchedSchemaFields.add(keyMappings[norm]);
            } else {
                unmatchedKeys.push(key);
            }
        });

        // If any key name does not match, return Key Error
        if (unmatchedKeys.length > 0) {
            return res.status(400).json({
                success: false,
                errorType: "KEY_ERROR",
                message: `Key error: The following ${unmatchedKeys.length} key(s) in the file do not match: ${unmatchedKeys.map((k) => `'${k}'`).join(", ")}. Every column key must match the expected schema.`,
                unmatchedKeys: unmatchedKeys,
                expectedKeys: EXPECTED_FILE_KEYS,
            });
        }

        // Check for missing expected keys from the screenshot template
        const isStrictAll = req.query.strictAll !== "false";
        if (isStrictAll) {
            const missingKeys = EXPECTED_FILE_KEYS.filter((expKey) => {
                const norm = normalizeKey(expKey);
                const targetProp = keyMappings[norm];
                return !matchedSchemaFields.has(targetProp);
            });

            if (missingKeys.length > 0) {
                return res.status(400).json({
                    success: false,
                    errorType: "KEY_ERROR",
                    message: `Key error: The following ${missingKeys.length} expected key(s) are not matched / missing in the uploaded file: ${missingKeys.map((k) => `'${k}'`).join(", ")}.`,
                    missingKeys: missingKeys,
                    unmatchedKeys: [],
                    expectedKeys: EXPECTED_FILE_KEYS,
                });
            }
        } else {
            // At minimum, Email must always be present
            if (!matchedSchemaFields.has("email")) {
                return res.status(400).json({
                    success: false,
                    errorType: "KEY_ERROR",
                    message: "Key error: Missing required key 'Email' in uploaded file.",
                    missingKeys: ["Email"],
                    unmatchedKeys: [],
                    expectedKeys: EXPECTED_FILE_KEYS,
                });
            }
        }

        // 3. Validate rows and detect in-file duplicates
        const duplicateEntries = [];
        const seenInFileEmails = new Map();
        const candidates = [];

        rawRows.forEach((row, idx) => {
            const rowNumber = idx + 2; // Excel row numbering: header is 1, first data row is 2

            if (isRowEmpty(row)) {
                return; // Skip blank lines silently
            }

            const mapped = mapRowToSchema(row);
            const email = (mapped.email || "").toLowerCase().trim();

            if (!email) {
                duplicateEntries.push({
                    row: rowNumber,
                    email: "",
                    name: `${mapped.firstName || ""} ${mapped.lastName || ""}`.trim(),
                    company: mapped.companyName || "",
                    reason: "Missing email address",
                    data: row,
                });
                return;
            }

            // Check if email already appeared earlier in this uploaded file
            if (seenInFileEmails.has(email)) {
                duplicateEntries.push({
                    row: rowNumber,
                    email: email,
                    name: `${mapped.firstName || ""} ${mapped.lastName || ""}`.trim(),
                    company: mapped.companyName || "",
                    reason: `Duplicate email within file (first seen at row ${seenInFileEmails.get(email)})`,
                    data: row,
                });
                return;
            }

            seenInFileEmails.set(email, rowNumber);
            candidates.push({
                rowNumber,
                email,
                mapped,
                originalRow: row,
            });
        });

        // 3. Check candidate emails against existing records in Database
        const candidateEmails = candidates.map((c) => c.email);
        const existingDocsInDb = await UploadedLead.find({
            email: { $in: candidateEmails },
        })
            .select("email count firstName lastName companyName")
            .lean();

        const existingDbEmailsMap = new Map();
        existingDocsInDb.forEach((doc) => {
            if (doc.email) {
                existingDbEmailsMap.set(doc.email.toLowerCase().trim(), doc);
            }
        });

        const validCandidatesToInsert = [];
        for (const candidate of candidates) {
            if (existingDbEmailsMap.has(candidate.email)) {
                const existing = existingDbEmailsMap.get(candidate.email);
                duplicateEntries.push({
                    row: candidate.rowNumber,
                    email: candidate.email,
                    name: `${candidate.mapped.firstName || ""} ${candidate.mapped.lastName || ""}`.trim(),
                    company: candidate.mapped.companyName || "",
                    reason: "Email already exists in database",
                    existingRecord: {
                        _id: existing._id,
                        count: existing.count,
                        companyName: existing.companyName,
                    },
                    data: candidate.originalRow,
                });
            } else {
                validCandidatesToInsert.push(candidate);
            }
        }

        // 4. Generate sequential `count` numbers (1, 2, 3...)
        const lastRecord = await UploadedLead.findOne()
            .sort({ count: -1 })
            .select("count")
            .lean();

        let currentCount =
            lastRecord && typeof lastRecord.count === "number" ? lastRecord.count : 0;

        const documentsToSave = validCandidatesToInsert.map((item) => {
            currentCount += 1;
            return {
                ...item.mapped,
                count: currentCount,
                uploadedFileName: originalFileName,
                uploadedBy: req.info?._id || req.info?.id || null,
                raw: item.originalRow,
            };
        });

        // 5. Insert documents into DB
        let insertedDocs = [];
        if (documentsToSave.length > 0) {
            insertedDocs = await UploadedLead.insertMany(documentsToSave, { ordered: false });
        }

        // 6. Return response with duplicate entries
        return res.status(200).json({
            success: true,
            message: `File processed successfully. ${insertedDocs.length} record(s) saved, ${duplicateEntries.length} duplicate(s) skipped.`,
            summary: {
                totalRowsInFile: rawRows.length,
                insertedCount: insertedDocs.length,
                duplicateCount: duplicateEntries.length,
                startingCount: insertedDocs.length > 0 ? insertedDocs[0].count : null,
                endingCount:
                    insertedDocs.length > 0 ? insertedDocs[insertedDocs.length - 1].count : null,
            },
            duplicateEntries: duplicateEntries,
            data: insertedDocs,
        });
    } catch (error) {
        console.error("Error in uploadLeads:", error);
        return res.status(500).json({
            success: false,
            message: "An error occurred while uploading and processing the leads file.",
            error: error.message || error,
        });
    }
};

/**
 * Get all uploaded leads with pagination, search, and filtering
 */
exports.getAllUploadedLeads = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.max(1, parseInt(req.query.limit) || 20);
        const skip = (page - 1) * limit;

        const {
            search,
            industry,
            city,
            state,
            country,
            quality,
            emailStatus,
            seniority,
            sortBy = "count",
            sortOrder = "asc",
        } = req.query;

        const query = {};

        if (search) {
            const regex = new RegExp(search.trim(), "i");
            query.$or = [
                { firstName: regex },
                { lastName: regex },
                { title: regex },
                { companyName: regex },
                { email: regex },
                { industry: regex },
                { city: regex },
                { state: regex },
            ];
        }

        if (industry) query.industry = new RegExp(industry.trim(), "i");
        if (city) query.city = new RegExp(city.trim(), "i");
        if (state) query.state = new RegExp(state.trim(), "i");
        if (country) query.country = new RegExp(country.trim(), "i");
        if (quality) query.quality = new RegExp(quality.trim(), "i");
        if (emailStatus) query.emailStatus = new RegExp(emailStatus.trim(), "i");
        if (seniority) query.seniority = new RegExp(seniority.trim(), "i");

        // Filter by download status for separate frontend sections
        if (req.query.isDownloaded !== undefined) {
            query.isDownloaded =
                req.query.isDownloaded === "true" || req.query.isDownloaded === true;
        }

        // Filter by count number range (e.g. fromCount=201&toCount=300 or countRange=201-300)
        const fromCount = req.query.fromCount || req.query.startCount || req.query.countFrom;
        const toCount = req.query.toCount || req.query.endCount || req.query.countTo;
        if (fromCount || toCount) {
            query.count = query.count || {};
            if (fromCount) query.count.$gte = parseInt(fromCount);
            if (toCount) query.count.$lte = parseInt(toCount);
        }
        if (req.query.countRange) {
            const parts = req.query.countRange.split("-").map((p) => parseInt(p.trim()));
            if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                query.count = { $gte: parts[0], $lte: parts[1] };
            }
        }

        const sortDirection = sortOrder.toLowerCase() === "desc" ? -1 : 1;
        const sortOptions = { [sortBy]: sortDirection };

        const [leads, totalCount, totalNotDownloaded, totalDownloaded] = await Promise.all([
            UploadedLead.find(query).sort(sortOptions).skip(skip).limit(limit).lean(),
            UploadedLead.countDocuments(query),
            UploadedLead.countDocuments({ isDownloaded: false }),
            UploadedLead.countDocuments({ isDownloaded: true }),
        ]);

        return res.status(200).json({
            success: true,
            total: totalCount,
            totalNotDownloaded,
            totalDownloaded,
            page,
            limit,
            totalPages: Math.ceil(totalCount / limit),
            data: leads,
        });
    } catch (error) {
        console.error("Error in getAllUploadedLeads:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Get single uploaded lead by MongoDB _id or sequential count
 */
exports.getUploadedLeadById = async (req, res) => {
    try {
        const { id } = req.params;

        let lead = null;
        if (/^\d+$/.test(id)) {
            // Lookup by sequential count
            lead = await UploadedLead.findOne({ count: parseInt(id) });
        } else {
            lead = await UploadedLead.findById(id);
        }

        if (!lead) {
            return res.status(404).json({
                success: false,
                message: "Uploaded lead record not found.",
            });
        }

        return res.status(200).json({
            success: true,
            data: lead,
        });
    } catch (error) {
        console.error("Error in getUploadedLeadById:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

const validateBodyKeys = (body) => {
    const allowedProps = new Set([
        "count",
        "firstName",
        "lastName",
        "title",
        "companyName",
        "companyNameForEmails",
        "email",
        "quality",
        "result",
        "free",
        "role",
        "emailStatus",
        "millionverifierQuality",
        "millionverifierResult",
        "primaryEmailSource",
        "primaryEmailVerificationSource",
        "primaryEmailVerifier",
        "seniority",
        "departments",
        "subDepartments",
        "employees",
        "industry",
        "keywords",
        "personLinkedinUrl",
        "website",
        "companyLinkedinUrl",
        "facebookUrl",
        "twitterUrl",
        "address",
        "city",
        "state",
        "country",
        "companyAddress",
        "companyCity",
        "companyState",
        "companyCountry",
        "companyPhone",
        "technologies",
        "annualRevenue",
        "uploadedFileName",
        "uploadedBy",
        "raw",
        "isDownloaded",
        "downloadedAt",
        "downloadedBy",
        "downloadBatchId",
    ]);

    const unmatched = [];
    Object.keys(body).forEach((key) => {
        const norm = normalizeKey(key);
        if (!allowedProps.has(key) && !keyMappings[norm]) {
            unmatched.push(key);
        }
    });

    return unmatched;
};

/**
 * Create a single lead manually (ensures no duplicate email and generates count)
 */
exports.createUploadedLead = async (req, res) => {
    try {
        const unmatchedKeys = validateBodyKeys(req.body);
        if (unmatchedKeys.length > 0) {
            return res.status(400).json({
                success: false,
                errorType: "KEY_ERROR",
                message: `Key error: The following key(s) are not matched: ${unmatchedKeys.map((k) => `'${k}'`).join(", ")}.`,
                unmatchedKeys,
                expectedKeys: EXPECTED_FILE_KEYS,
            });
        }

        const email = (req.body.email || "").toLowerCase().trim();

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required.",
            });
        }

        // Check if email already exists
        const existing = await UploadedLead.findOne({ email });
        if (existing) {
            return res.status(400).json({
                success: false,
                message: `Duplicate email: '${email}' already exists in database with count #${existing.count}.`,
                existingRecord: existing,
            });
        }

        // Get next sequential count
        const lastRecord = await UploadedLead.findOne()
            .sort({ count: -1 })
            .select("count")
            .lean();
        const nextCount =
            lastRecord && typeof lastRecord.count === "number" ? lastRecord.count + 1 : 1;

        const newLead = new UploadedLead({
            ...req.body,
            email,
            count: nextCount,
            uploadedBy: req.info?._id || req.info?.id || null,
        });

        const savedLead = await newLead.save();

        return res.status(201).json({
            success: true,
            message: "Lead created successfully.",
            data: savedLead,
        });
    } catch (error) {
        console.error("Error in createUploadedLead:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Update an existing lead record
 */
exports.updateUploadedLead = async (req, res) => {
    try {
        const unmatchedKeys = validateBodyKeys(req.body);
        if (unmatchedKeys.length > 0) {
            return res.status(400).json({
                success: false,
                errorType: "KEY_ERROR",
                message: `Key error: The following key(s) are not matched: ${unmatchedKeys.map((k) => `'${k}'`).join(", ")}.`,
                unmatchedKeys,
                expectedKeys: EXPECTED_FILE_KEYS,
            });
        }

        const { id } = req.params;

        if (req.body.email) {
            const email = req.body.email.toLowerCase().trim();
            // Check if another lead has this email
            const existing = await UploadedLead.findOne({
                email,
                _id: { $ne: id },
            });

            if (existing) {
                return res.status(400).json({
                    success: false,
                    message: `Cannot update: Email '${email}' is already in use by count #${existing.count}.`,
                });
            }
            req.body.email = email;
        }

        const updatedLead = await UploadedLead.findByIdAndUpdate(id, req.body, {
            new: true,
            runValidators: true,
        });

        if (!updatedLead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Lead updated successfully.",
            data: updatedLead,
        });
    } catch (error) {
        console.error("Error in updateUploadedLead:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Delete a single lead
 */
exports.deleteUploadedLead = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedLead = await UploadedLead.findByIdAndDelete(id);

        if (!deletedLead) {
            return res.status(404).json({
                success: false,
                message: "Lead not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Lead deleted successfully.",
        });
    } catch (error) {
        console.error("Error in deleteUploadedLead:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Check if an email already exists in database
 */
exports.checkEmailExists = async (req, res) => {
    try {
        const email = (req.query.email || req.body.email || "").toLowerCase().trim();

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email query parameter or body field is required.",
            });
        }

        const existing = await UploadedLead.findOne({ email }).select(
            "email count firstName lastName companyName"
        );

        return res.status(200).json({
            success: true,
            exists: !!existing,
            data: existing || null,
        });
    } catch (error) {
        console.error("Error in checkEmailExists:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Export leads to Excel XLSX or CSV file
 * - When onlyDownloaded/isDownloaded is true: Exports ONLY already downloaded leads (read-only, does not touch undownloaded leads or timestamps)
 * - Otherwise: Filters by count range on undownloaded leads (isDownloaded: false) and marks only those as downloaded
 */
exports.exportLeads = async (req, res) => {
    try {
        const fromCount =
            req.query.fromCount ||
            req.body?.fromCount ||
            req.query.startCount ||
            req.body?.startCount ||
            req.query.countFrom;

        const toCount =
            req.query.toCount ||
            req.body?.toCount ||
            req.query.endCount ||
            req.body?.endCount ||
            req.query.countTo;

        const countRange = req.query.countRange || req.body?.countRange;
        const limit = parseInt(req.query.limit || req.body?.limit || 0);
        const format = (req.query.format || req.body?.format || "xlsx").toLowerCase();

        // Download filter modes:
        // 1. onlyDownloaded: true / isDownloaded: true => Export ONLY previously downloaded leads (read-only, does not touch undownloaded leads)
        // 2. allowDownloaded: true => Export all (both downloaded and undownloaded)
        // 3. default (range download) => Export ONLY undownloaded leads (isDownloaded: false) and mark them as downloaded
        const onlyDownloaded =
            req.query.onlyDownloaded === "true" ||
            req.body?.onlyDownloaded === true ||
            req.query.isDownloaded === "true" ||
            req.body?.isDownloaded === true;

        const allowDownloaded =
            req.query.allowDownloaded === "true" ||
            req.body?.allowDownloaded === true ||
            req.query.reDownload === "true" ||
            req.body?.reDownload === true;

        const query = {};

        if (onlyDownloaded) {
            query.isDownloaded = true;
        } else if (!allowDownloaded) {
            query.isDownloaded = false;
        }

        // Apply count range filter
        if (fromCount || toCount) {
            query.count = {};
            if (fromCount) query.count.$gte = parseInt(fromCount);
            if (toCount) query.count.$lte = parseInt(toCount);
        } else if (countRange) {
            const parts = countRange.split("-").map((p) => parseInt(p.trim()));
            if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                query.count = { $gte: parts[0], $lte: parts[1] };
            }
        }

        let queryBuilder = UploadedLead.find(query).sort({ count: 1 });
        if (limit > 0) {
            queryBuilder = queryBuilder.limit(limit);
        }

        const leads = await queryBuilder.lean();

        if (!leads || leads.length === 0) {
            return res.status(404).json({
                success: false,
                message: onlyDownloaded
                    ? "No downloaded entries found matching the requested criteria."
                    : "No undownloaded entries found matching the requested count criteria. These entries may have already been downloaded or do not exist.",
                criteria: {
                    fromCount: fromCount ? parseInt(fromCount) : null,
                    toCount: toCount ? parseInt(toCount) : null,
                    countRange: countRange || null,
                    onlyDownloaded,
                    onlyNotDownloaded: !allowDownloaded && !onlyDownloaded,
                },
            });
        }

        // Only mark as downloaded and assign new batch/timestamp for newly downloaded leads
        // When exporting already downloaded entries, DO NOT modify their status or overwrite timestamps
        const downloadTime = new Date();
        const minCount = leads[0].count;
        const maxCount = leads[leads.length - 1].count;
        let batchId = `BATCH_${Date.now()}_COUNT_${minCount}_TO_${maxCount}`;
        const userId = req.info?._id || req.info?.id || null;

        if (!onlyDownloaded) {
            const leadIds = leads.map((lead) => lead._id);
            await UploadedLead.updateMany(
                { _id: { $in: leadIds } },
                {
                    $set: {
                        isDownloaded: true,
                        downloadedAt: downloadTime,
                        downloadedBy: userId,
                        downloadBatchId: batchId,
                    },
                }
            );
        }

        // Prepare spreadsheet export data
        const exportData = leads.map((lead) => ({
            Count: lead.count,
            "First Name": lead.firstName,
            "Last Name": lead.lastName,
            Title: lead.title,
            "Company Name": lead.companyName,
            "Company Name for Emails": lead.companyNameForEmails,
            Email: lead.email,
            quality: lead.quality,
            result: lead.result,
            free: lead.free,
            role: lead.role,
            "Email Status": lead.emailStatus,
            "millionverifier quality": lead.millionverifierQuality,
            "millionverifier result": lead.millionverifierResult,
            "Primary Email Source": lead.primaryEmailSource,
            "Primary Email Verification Source":
                lead.primaryEmailVerificationSource || lead.primaryEmailVerifier,
            "Primary Email Verifier":
                lead.primaryEmailVerifier || lead.primaryEmailVerificationSource,
            Seniority: lead.seniority,
            Departments: lead.departments,
            "Sub Departments": lead.subDepartments,
            "# Employees": lead.employees,
            Industry: lead.industry,
            Keywords: lead.keywords,
            "Person Linkedin Url": lead.personLinkedinUrl,
            Website: lead.website,
            "Company Linkedin Url": lead.companyLinkedinUrl,
            "Facebook Url": lead.facebookUrl,
            "Twitter Url": lead.twitterUrl,
            Address: lead.address,
            City: lead.city,
            State: lead.state,
            Country: lead.country,
            "Company Address": lead.companyAddress,
            "Company City": lead.companyCity,
            "Company State": lead.companyState,
            "Company Country": lead.companyCountry,
            "Company Phone": lead.companyPhone,
            Technologies: lead.technologies,
            "Annual Revenue": lead.annualRevenue,
            "Downloaded Date": lead.downloadedAt
                ? new Date(lead.downloadedAt).toISOString().replace("T", " ").substring(0, 19)
                : downloadTime.toISOString().replace("T", " ").substring(0, 19),
            "Download Batch": lead.downloadBatchId || batchId,
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        XLSX.utils.book_append_sheet(workbook, worksheet, "Downloaded Leads");

        const isCsv = format === "csv";
        const buffer = XLSX.write(workbook, {
            bookType: isCsv ? "csv" : "xlsx",
            type: "buffer",
        });

        const fileExt = isCsv ? "csv" : "xlsx";
        const contentType = isCsv
            ? "text/csv"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

        const fileNamePrefix = onlyDownloaded
            ? `Downloaded_Leads_Archive_${minCount}_to_${maxCount}`
            : `Leads_Count_${minCount}_to_${maxCount}`;

        res.setHeader("Content-Type", contentType);
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=${fileNamePrefix}_${Date.now()}.${fileExt}`
        );
        res.setHeader("X-Total-Downloaded", leads.length);
        res.setHeader("X-Count-Range", `${minCount}-${maxCount}`);

        return res.send(buffer);
    } catch (error) {
        console.error("Error in exportLeads:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Section 1 Endpoint: Get all NOT downloaded leads
 */
exports.getNotDownloadedLeads = async (req, res) => {
    req.query.isDownloaded = "false";
    return exports.getAllUploadedLeads(req, res);
};

/**
 * Section 2 Endpoint: Get all DOWNLOADED leads (includes downloadedAt date)
 */
exports.getDownloadedLeads = async (req, res) => {
    req.query.isDownloaded = "true";
    return exports.getAllUploadedLeads(req, res);
};

/**
 * Mark a count range or array of leads as downloaded via API
 */
exports.markLeadsAsDownloaded = async (req, res) => {
    try {
        const { fromCount, toCount, countRange, ids } = req.body;

        const query = {};
        if (Array.isArray(ids) && ids.length > 0) {
            query._id = { $in: ids };
        } else if (fromCount || toCount) {
            query.count = {};
            if (fromCount) query.count.$gte = parseInt(fromCount);
            if (toCount) query.count.$lte = parseInt(toCount);
        } else if (countRange) {
            const parts = countRange.split("-").map((p) => parseInt(p.trim()));
            if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                query.count = { $gte: parts[0], $lte: parts[1] };
            }
        } else {
            return res.status(400).json({
                success: false,
                message: "Please provide a count range (fromCount/toCount or countRange) or ids.",
            });
        }

        const downloadTime = new Date();
        const batchId = `MANUAL_MARK_${Date.now()}`;
        const userId = req.info?._id || req.info?.id || null;

        const result = await UploadedLead.updateMany(query, {
            $set: {
                isDownloaded: true,
                downloadedAt: downloadTime,
                downloadedBy: userId,
                downloadBatchId: batchId,
            },
        });

        return res.status(200).json({
            success: true,
            message: `Successfully marked ${result.modifiedCount} lead(s) as downloaded.`,
            modifiedCount: result.modifiedCount,
            downloadedAt: downloadTime,
            batchId,
        });
    } catch (error) {
        console.error("Error in markLeadsAsDownloaded:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};

/**
 * Reset download status back to not-downloaded (useful for admin / testing)
 */
exports.resetDownloadedStatus = async (req, res) => {
    try {
        const { fromCount, toCount, countRange, ids, resetAll } = req.body;

        const query = {};
        if (resetAll === true) {
            // Reset all
        } else if (Array.isArray(ids) && ids.length > 0) {
            query._id = { $in: ids };
        } else if (fromCount || toCount) {
            query.count = {};
            if (fromCount) query.count.$gte = parseInt(fromCount);
            if (toCount) query.count.$lte = parseInt(toCount);
        } else if (countRange) {
            const parts = countRange.split("-").map((p) => parseInt(p.trim()));
            if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                query.count = { $gte: parts[0], $lte: parts[1] };
            }
        } else {
            return res.status(400).json({
                success: false,
                message: "Please specify count range, ids, or resetAll: true.",
            });
        }

        const result = await UploadedLead.updateMany(query, {
            $set: {
                isDownloaded: false,
                downloadedAt: null,
                downloadedBy: null,
                downloadBatchId: null,
            },
        });

        return res.status(200).json({
            success: true,
            message: `Reset download status for ${result.modifiedCount} lead(s). They are now available for download again.`,
            modifiedCount: result.modifiedCount,
        });
    } catch (error) {
        console.error("Error in resetDownloadedStatus:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message || error,
        });
    }
};
