const UploadedLead = require("../models/uploadedLeadsModel");
const XLSX = require("xlsx");
const fs = require("fs");
const axios = require("axios");

// Helper: Normalize key by stripping non-alphanumeric characters and lowercase
const normalizeKey = (key) =>
    key ? key.toString().toLowerCase().replace(/[^a-z0-9]/g, "") : "";

// Map normalized file headers to schema fields
const keyMappings = {
    // Personal Information
    firstname: "firstName",
    first: "firstName",
    fname: "firstName",
    givenname: "firstName",
    lastname: "lastName",
    last: "lastName",
    lname: "lastName",
    surname: "lastName",
    familyname: "lastName",
    title: "title",
    jobtitle: "title",
    position: "title",

    // Company Information
    companyname: "companyName",
    company: "companyName",
    organization: "companyName",
    companynameforemails: "companyNameForEmails",
    companynameforemail: "companyNameForEmails",
    companynamefore: "companyNameForEmails",

    // Contact & Verification Details
    email: "email",
    emailaddress: "email",
    primaryemail: "email",
    quality: "quality",
    result: "result",
    free: "free",
    role: "role",
    emailstatus: "emailStatus",
    statusofemail: "emailStatus",
    millionverifierquality: "millionverifierQuality",
    millionverifierresult: "millionverifierResult",
    primaryemailsource: "primaryEmailSource",
    primaryemailverificationsource: "primaryEmailVerificationSource",
    primaryemailverifier: "primaryEmailVerificationSource",
    primaryemailverifi: "primaryEmailVerificationSource",
    primaryemailverification: "primaryEmailVerificationSource",

    // Organizational & Industry Details
    seniority: "seniority",
    departments: "departments",
    department: "departments",
    subdepartments: "subDepartments",
    subdepartment: "subDepartments",
    employees: "employees",
    numemployees: "employees",
    numberofemployees: "employees",
    employeecount: "employees",
    industry: "industry",
    keywords: "keywords",
    keyword: "keywords",

    // Social Links & Web
    personlinkedinurl: "personLinkedinUrl",
    linkedinurl: "personLinkedinUrl",
    personlinkedin: "personLinkedinUrl",
    linkedin: "personLinkedinUrl",
    website: "website",
    companywebsite: "website",
    url: "website",
    companylinkedinurl: "companyLinkedinUrl",
    companylinkedin: "companyLinkedinUrl",
    facebookurl: "facebookUrl",
    facebook: "facebookUrl",
    twitterurl: "twitterUrl",
    twitter: "twitterUrl",

    // Person Location
    address: "address",
    personaddress: "address",
    city: "city",
    personcity: "city",
    state: "state",
    personstate: "state",
    country: "country",
    personcountry: "country",

    // Company Location & Info
    companyaddress: "companyAddress",
    companycity: "companyCity",
    companystate: "companyState",
    companycountry: "companyCountry",
    companyphone: "companyPhone",
    phone: "companyPhone",
    phonenumber: "companyPhone",
    technologies: "technologies",
    technology: "technologies",
    annualrevenue: "annualRevenue",
    revenue: "annualRevenue",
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

        // 2. Validate rows and detect in-file duplicates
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

        const sortDirection = sortOrder.toLowerCase() === "desc" ? -1 : 1;
        const sortOptions = { [sortBy]: sortDirection };

        const [leads, totalCount] = await Promise.all([
            UploadedLead.find(query).sort(sortOptions).skip(skip).limit(limit).lean(),
            UploadedLead.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            total: totalCount,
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

/**
 * Create a single lead manually (ensures no duplicate email and generates count)
 */
exports.createUploadedLead = async (req, res) => {
    try {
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
 * Export leads to Excel XLSX file
 */
exports.exportLeads = async (req, res) => {
    try {
        const leads = await UploadedLead.find().sort({ count: 1 }).lean();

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
            "Primary Email Verification Source": lead.primaryEmailVerificationSource || lead.primaryEmailVerifier,
            "Primary Email Verifier": lead.primaryEmailVerifier || lead.primaryEmailVerificationSource,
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
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(exportData);
        XLSX.utils.book_append_sheet(workbook, worksheet, "Uploaded Leads");

        const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=Uploaded_Leads_${Date.now()}.xlsx`
        );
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
