const ProspectClientDoc = require("../models/prospectClientDocModel");

// Create
exports.createProspectClientDoc = async (req, res) => {
    try {
        const doc = new ProspectClientDoc({ ...req.body });
        const saved = await doc.save();

        return res.status(201).json({
            success: true,
            message: "Prospect client document created successfully.",
            data: saved,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error,
        });
    }
};

// Get All (with search by companyName / contactName + pagination)
exports.getAllProspectClientDocs = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page) : 1;
        const limit = req.query.limit ? parseInt(req.query.limit) : 20;
        const skip = (page - 1) * limit;
        const { name } = req.query;

        const filter = {};

        if (name) {
            filter.$or = [
                { companyName: { $regex: name, $options: "i" } },
                { contactName: { $regex: name, $options: "i" } },
            ];
        }

        const [data, totalCount] = await Promise.all([
            ProspectClientDoc.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
            ProspectClientDoc.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "Prospect client documents retrieved successfully.",
            data,
            totalCount,
            pagination: {
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit),
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error,
        });
    }
};

// Get Single by ID
exports.getProspectClientDocById = async (req, res) => {
    try {
        const { id } = req.params;
        const doc = await ProspectClientDoc.findById(id);

        if (!doc) {
            return res.status(404).json({
                success: false,
                message: "Prospect client document not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Prospect client document retrieved successfully.",
            data: doc,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error,
        });
    }
};

// Update
exports.updateProspectClientDoc = async (req, res) => {
    try {
        const { id } = req.params;
        const doc = await ProspectClientDoc.findByIdAndUpdate(id, req.body, { new: true });

        if (!doc) {
            return res.status(404).json({
                success: false,
                message: "Prospect client document not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Prospect client document updated successfully.",
            data: doc,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error,
        });
    }
};

// Delete
exports.deleteProspectClientDoc = async (req, res) => {
    try {
        const { id } = req.params;
        const doc = await ProspectClientDoc.findByIdAndDelete(id);

        if (!doc) {
            return res.status(404).json({
                success: false,
                message: "Prospect client document not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Prospect client document deleted successfully.",
            data: doc,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error,
        });
    }
};
