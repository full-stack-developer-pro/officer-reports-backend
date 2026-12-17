const MasterLead = require("../models/masterLeadModel");
const MasterLeadActivity = require("../models/masterLeadActivityModel");
const Admin = require("../models/officersModel");
const { deleteEmailThreadsByContext } = require("../services/emailThreadCleanupService");

const getAdminInfoFromReq = async (req) => {
    let adminId = req.info?._id || req.info?.id || null;
    let role = req.info?.role || "admin";
    let adminName = "Admin";

    if (adminId) {
        try {
            const admin = await Admin.findById(adminId).select("firstName lastName userName role");
            if (admin) {
                const fullName = `${admin.firstName || ""} ${admin.lastName || ""}`.trim();
                adminName = fullName || admin.userName || "Admin";
                if (admin.role) {
                    role = admin.role;
                }
            }
        } catch (err) {
            console.error("Error fetching admin details for activity log:", err);
        }
    }
    return { adminId, adminName, role };
};

exports.createMasterLead = async (req, res) => {
    try {
        const {
            companyName,
            address,
            city,
            website,
            numberOfLocations,
            locations,
            contactInformation,
            secondaryContact,
            leadSource,
            sourceDetail,
            industryId,
            industryServiceCategoryId,
            marketingStatus,
            salesStatus,
        } = req.body;

        const masterLead = await MasterLead.create({
            companyName,
            address,
            city,
            website,
            numberOfLocations,
            locations,
            contactInformation,
            secondaryContact,
            leadSource,
            sourceDetail,
            industryId,
            industryServiceCategoryId,
            marketingStatus,
            salesStatus,
        });

        // Log admin activity
        const adminInfo = await getAdminInfoFromReq(req);
        await MasterLeadActivity.create({
            masterLeadId: masterLead._id,
            adminId: adminInfo.adminId,
            adminName: adminInfo.adminName,
            role: adminInfo.role,
            activity: "Created Master Lead",
            details: {
                companyName: masterLead.companyName,
                marketingStatus: masterLead.marketingStatus,
                salesStatus: masterLead.salesStatus,
            },
        });

        res.status(201).json({
            success: true,
            message: "Master prospect/lead record created successfully.",
            data: masterLead,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error creating master prospect/lead record.",
            error: error.message,
        });
    }
};

exports.getAllMasterLeads = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;
        const { search, city, marketingStatus, salesStatus, leadSource, industryId, industryServiceCategoryId, isArchived, isClosed } = req.query;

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

        const filter = { isArchived: { $ne: true } };
        if (isArchived === "true") {
            filter.isArchived = true;
        }
        if (isClosed === "true") {
            filter.isClosed = true;
        } else if (isClosed === "false") {
            filter.isClosed = { $ne: true };
        }
        const andConditions = [];

        if (search) {
            andConditions.push({
                $or: [
                    { companyName: { $regex: search, $options: "i" } },
                    { city: { $regex: search, $options: "i" } },
                    { "locations.city": { $regex: search, $options: "i" } },
                    { "locations.address": { $regex: search, $options: "i" } },
                    { "contactInformation.contactName": { $regex: search, $options: "i" } },
                    { "contactInformation.email": { $regex: search, $options: "i" } },
                    { "locations.contactInformation.contactName": { $regex: search, $options: "i" } },
                    { "locations.contactInformation.email": { $regex: search, $options: "i" } },
                    { "secondaryContact.contactName": { $regex: search, $options: "i" } },
                    { "secondaryContact.email": { $regex: search, $options: "i" } },
                    { "locations.secondaryContact.contactName": { $regex: search, $options: "i" } },
                    { "locations.secondaryContact.email": { $regex: search, $options: "i" } },
                ],
            });
        }

        if (city) {
            andConditions.push({
                $or: [
                    { city: { $regex: city, $options: "i" } },
                    { "locations.city": { $regex: city, $options: "i" } },
                ],
            });
        }

        if (andConditions.length > 0) {
            filter.$and = andConditions;
        }

        if (marketingStatus) {
            filter.marketingStatus = marketingStatus;
        }

        if (salesStatus) {
            filter.salesStatus = salesStatus;
        }

        if (leadSource) {
            filter.leadSource = { $regex: leadSource, $options: "i" };
        }

        if (industryId) {
            filter.industryId = industryId;
        }

        if (industryServiceCategoryId) {
            filter.industryServiceCategoryId = industryServiceCategoryId;
        }

        let query = MasterLead.find(filter)
            .populate("industryId", "name")
            .populate("industryServiceCategoryId", "name")
            .sort({ createdAt: -1 });

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const data = await query;
        const total = await MasterLead.countDocuments(filter);

        res.status(200).json({
            success: true,
            message: "Master prospect/lead records retrieved successfully.",
            data,
            pagination: page && limit ? {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            } : null,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving master prospect/lead records.",
            error: error.message,
        });
    }
};

exports.getMasterLeadById = async (req, res) => {
    try {
        const { id } = req.params;
        const masterLead = await MasterLead.findById(id)
            .populate("industryId", "name")
            .populate("industryServiceCategoryId", "name");

        if (!masterLead) {
            return res.status(404).json({
                success: false,
                message: "Master prospect/lead record not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Master prospect/lead record retrieved successfully.",
            data: masterLead,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving master prospect/lead record.",
            error: error.message,
        });
    }
};

exports.updateMasterLead = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        const existingLead = await MasterLead.findById(id);
        if (!existingLead) {
            return res.status(404).json({
                success: false,
                message: "Master prospect/lead record not found.",
            });
        }

        if (Array.isArray(updateData.locations) && updateData.numberOfLocations === undefined) {
            updateData.numberOfLocations = updateData.locations.length;
        }

        const updatedMasterLead = await MasterLead.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        )
            .populate("industryId", "name")
            .populate("industryServiceCategoryId", "name");

        let activityText = "Updated Master Lead";
        if (updateData.marketingStatus && updateData.marketingStatus !== existingLead.marketingStatus) {
            activityText = `Marketing Status changed from '${existingLead.marketingStatus}' to '${updateData.marketingStatus}'`;
        } else if (updateData.salesStatus && updateData.salesStatus !== existingLead.salesStatus) {
            activityText = `Sales Status changed from '${existingLead.salesStatus}' to '${updateData.salesStatus}'`;
        }

        // Log admin activity
        const adminInfo = await getAdminInfoFromReq(req);
        await MasterLeadActivity.create({
            masterLeadId: id,
            adminId: adminInfo.adminId,
            adminName: adminInfo.adminName,
            role: adminInfo.role,
            activity: activityText,
            details: updateData,
        });

        res.status(200).json({
            success: true,
            message: "Master prospect/lead record updated successfully.",
            data: updatedMasterLead,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error updating master prospect/lead record.",
            error: error.message,
        });
    }
};

exports.deleteMasterLead = async (req, res) => {
    try {
        const { id } = req.params;
        const masterLead = await MasterLead.findById(id);

        if (!masterLead) {
            return res.status(404).json({
                success: false,
                message: "Master prospect/lead record not found.",
            });
        }

        const deletedEmails = await deleteEmailThreadsByContext(
            masterLead._id,
            ["MasterLead"]
        );
        const deletedMasterLead = await MasterLead.findByIdAndDelete(masterLead._id);

        if (!deletedMasterLead) {
            return res.status(404).json({
                success: false,
                message: "Master prospect/lead record not found.",
            });
        }

        // Log admin activity
        const adminInfo = await getAdminInfoFromReq(req);
        await MasterLeadActivity.create({
            masterLeadId: id,
            adminId: adminInfo.adminId,
            adminName: adminInfo.adminName,
            role: adminInfo.role,
            activity: "Deleted Master Lead",
            details: {
                companyName: deletedMasterLead.companyName,
                city: deletedMasterLead.city || deletedMasterLead.locations?.[0]?.city || null,
            },
        });

        res.status(200).json({
            success: true,
            message: "Master prospect/lead record deleted successfully.",
            data: deletedMasterLead,
            ...deletedEmails,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error deleting master prospect/lead record.",
            error: error.message,
        });
    }
};

exports.checkExistingContact = async (req, res) => {
    try {
        const email = req.body.email || req.query.email;
        const phone = req.body.phone || req.body.number || req.query.phone || req.query.number;

        if (!email && !phone) {
            return res.status(400).json({
                success: false,
                message: "Please provide email or phone/number to check.",
            });
        }

        const conditions = [];

        if (email) {
            const cleanEmail = email.trim();
            conditions.push(
                { "contactInformation.email": { $regex: `^${cleanEmail}$`, $options: "i" } },
                { "secondaryContact.email": { $regex: `^${cleanEmail}$`, $options: "i" } },
                { "locations.contactInformation.email": { $regex: `^${cleanEmail}$`, $options: "i" } },
                { "locations.secondaryContact.email": { $regex: `^${cleanEmail}$`, $options: "i" } }
            );
        }

        if (phone) {
            const cleanPhone = phone.trim();
            conditions.push(
                { "contactInformation.phone": cleanPhone },
                { "secondaryContact.phone": cleanPhone },
                { "locations.contactInformation.phone": cleanPhone },
                { "locations.secondaryContact.phone": cleanPhone }
            );
        }

        const existingLead = await MasterLead.findOne({ $or: conditions })
            .populate("industryId", "name")
            .populate("industryServiceCategoryId", "name");

        if (!existingLead) {
            return res.status(200).json({
                success: true,
                exists: false,
                emailExists: false,
                phoneExists: false,
                message: "No record found with the provided email or phone number.",
                data: null,
            });
        }

        let emailExists = false;
        let phoneExists = false;

        if (email) {
            const cleanEmail = email.trim().toLowerCase();
            if (
                existingLead.contactInformation?.email?.toLowerCase() === cleanEmail ||
                existingLead.secondaryContact?.email?.toLowerCase() === cleanEmail ||
                existingLead.locations?.some(
                    (loc) =>
                        loc.contactInformation?.email?.toLowerCase() === cleanEmail ||
                        loc.secondaryContact?.email?.toLowerCase() === cleanEmail
                )
            ) {
                emailExists = true;
            }
        }

        if (phone) {
            const cleanPhone = phone.trim();
            if (
                existingLead.contactInformation?.phone === cleanPhone ||
                existingLead.secondaryContact?.phone === cleanPhone ||
                existingLead.locations?.some(
                    (loc) =>
                        loc.contactInformation?.phone === cleanPhone ||
                        loc.secondaryContact?.phone === cleanPhone
                )
            ) {
                phoneExists = true;
            }
        }

        res.status(200).json({
            success: true,
            exists: true,
            emailExists,
            phoneExists,
            message: "Record found with the provided email or phone number.",
            data: existingLead,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error checking existing contact.",
            error: error.message,
        });
    }
};

exports.getMasterLeadActivities = async (req, res) => {
    try {
        const { masterLeadId } = req.params;
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;

        let query = MasterLeadActivity.find({ masterLeadId })
            .populate("adminId", "firstName lastName userName emailAddress role")
            .sort({ createdAt: -1 });

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const data = await query;
        const total = await MasterLeadActivity.countDocuments({ masterLeadId });

        res.status(200).json({
            success: true,
            message: "Master lead activity logs retrieved successfully.",
            data,
            pagination: page && limit ? {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            } : null,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving master lead activity logs.",
            error: error.message,
        });
    }
};

exports.getAllMasterLeadActivities = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : null;
        const limit = req.query.limit ? parseInt(req.query.limit) : null;

        let query = MasterLeadActivity.find()
            .populate("masterLeadId", "companyName city")
            .populate("adminId", "firstName lastName userName emailAddress role")
            .sort({ createdAt: -1 });

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const data = await query;
        const total = await MasterLeadActivity.countDocuments();

        res.status(200).json({
            success: true,
            message: "All master lead activity logs retrieved successfully.",
            data,
            pagination: page && limit ? {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            } : null,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error retrieving all master lead activity logs.",
            error: error.message,
        });
    }
};
