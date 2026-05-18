const Contractor = require('../models/contractModel');

exports.createContractor = async (req, res) => {
    try {
        const contractor = await Contractor.create(req.body);

        res.status(201).json({
            success: true,
            message: "Contractor created successfully.",
            data: contractor
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.getAllContractors = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const contractors = await Contractor.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

        res.status(200).json({
            success: true,
            message: "Contractors retrieved successfully.",
            data: contractors,
            pagination: {
                total: await Contractor.countDocuments(),
                page,
                limit
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.getContractorById = async (req, res) => {
    try {
        const contractor = await Contractor.findById(req.params.id);

        if (!contractor) {
            return res.status(404).json({
                success: false,
                message: "Contractor not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Contractor retrieved successfully.",
            data: contractor
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.updateContractor = async (req, res) => {
    try {
        const contractor = await Contractor.findByIdAndUpdate(req.params.id, req.body, { new: true });

        if (!contractor) {
            return res.status(404).json({
                success: false,
                message: "Contractor not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Contractor updated successfully.",
            data: contractor
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.deleteContractor = async (req, res) => {
    try {
        const contractor = await Contractor.findByIdAndDelete(req.params.id);

        if (!contractor) {
            return res.status(404).json({
                success: false,
                message: "Contractor not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Contractor deleted successfully."
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};

exports.filterContractors = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const { name } = req.query;
        const filter = {};

        if (name) {
            filter.$or = [
                { name: { $regex: name, $options: "i" } },
                { email: { $regex: name, $options: "i" } },
            ];
        }

        const contractors = await Contractor.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

        res.status(200).json({
            success: true,
            message: "Contractors retrieved successfully.",
            data: contractors,
            pagination: {
                total: await Contractor.countDocuments(filter),
                page,
                limit
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error
        });
    }
};
