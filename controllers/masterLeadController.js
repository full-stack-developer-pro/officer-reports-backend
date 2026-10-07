const MasterLead = require("../models/masterLeadModel");

exports.createMasterLead = async (req, res) => {
    try {
        const {
            companyName,
            address,
            city,
            website,
            numberOfLocations,
            contactInformation,
            secondaryContact,
            leadSource,
            sourceDetail,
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
            contactInformation,
            secondaryContact,
            leadSource,
            sourceDetail,
            industryServiceCategoryId,
            marketingStatus,
            salesStatus,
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
        const { search, city, marketingStatus, salesStatus, leadSource, industryServiceCategoryId } = req.query;

        const filter = {};

        if (search) {
            filter.$or = [
                { companyName: { $regex: search, $options: "i" } },
                { city: { $regex: search, $options: "i" } },
                { "contactInformation.contactName": { $regex: search, $options: "i" } },
                { "contactInformation.email": { $regex: search, $options: "i" } },
            ];
        }

        if (city) {
            filter.city = { $regex: city, $options: "i" };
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

        if (industryServiceCategoryId) {
            filter.industryServiceCategoryId = industryServiceCategoryId;
        }

        let query = MasterLead.find(filter)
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
        const masterLead = await MasterLead.findById(id).populate("industryServiceCategoryId", "name");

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

        const updatedMasterLead = await MasterLead.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        ).populate("industryServiceCategoryId", "name");

        if (!updatedMasterLead) {
            return res.status(404).json({
                success: false,
                message: "Master prospect/lead record not found.",
            });
        }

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
        const deletedMasterLead = await MasterLead.findByIdAndDelete(id);

        if (!deletedMasterLead) {
            return res.status(404).json({
                success: false,
                message: "Master prospect/lead record not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Master prospect/lead record deleted successfully.",
            data: deletedMasterLead,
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
