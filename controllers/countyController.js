const mongoose = require("mongoose");
const County = require("../models/countyModel");
const City = require("../models/cityModel");


/**
 * Create a new County
 */
exports.createCounty = async (req, res) => {
    try {
        const { name, region, state, isActive } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "County name is required.",
            });
        }

        const trimmedName = name.trim();

        // Check if county with same name already exists (case-insensitive)
        const existing = await County.findOne({
            name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: `County '${trimmedName}' already exists.`,
                data: existing,
            });
        }

        const county = await County.create({
            name: trimmedName,
            region: region || "Southern California",
            state: state || "California",
            isActive: typeof isActive === "boolean" ? isActive : true,
        });

        return res.status(201).json({
            success: true,
            message: "County created successfully.",
            data: county,
        });
    } catch (error) {
        console.error("Error creating county:", error);
        return res.status(500).json({
            success: false,
            message: "Error creating county.",
            error: error.message,
        });
    }
};

/**
 * Get all counties with filtering, search, and pagination
 */
exports.getAllCounties = async (req, res) => {
    try {
        const { search, name, region, state, isActive, includeCities } = req.query;
        const page = req.query.page ? parseInt(req.query.page, 10) : null;
        const limit = req.query.limit ? parseInt(req.query.limit, 10) : null;

        const filter = {};

        const searchKeyword = search || name;
        if (searchKeyword) {
            filter.name = { $regex: searchKeyword.trim(), $options: "i" };
        }

        if (region) {
            filter.region = { $regex: new RegExp(`^${region.trim()}$`, "i") };
        }

        if (state) {
            filter.state = { $regex: new RegExp(`^${state.trim()}$`, "i") };
        }

        if (typeof isActive !== "undefined" && isActive !== "") {
            filter.isActive = isActive === "true" || isActive === true;
        }

        let query = County.find(filter).sort({ name: 1 });

        if (includeCities === "true" || includeCities === true) {
            query = query.populate({
                path: "cities",
                match: { isActive: true },
                select: "name region state isActive",
                options: { sort: { name: 1 } },
            });
        }

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const [counties, total] = await Promise.all([
            query.exec(),
            County.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "Counties retrieved successfully.",
            data: counties,
            pagination:
                page && limit
                    ? {
                          total,
                          page,
                          limit,
                          totalPages: Math.ceil(total / limit),
                      }
                    : null,
        });
    } catch (error) {
        console.error("Error retrieving counties:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving counties.",
            error: error.message,
        });
    }
};

/**
 * Get a single county by ID
 */
exports.getCountyById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid County ID format.",
            });
        }

        const includeCities = req.query.includeCities !== "false";

        let query = County.findById(id);
        if (includeCities) {
            query = query.populate({
                path: "cities",
                select: "name region state isActive",
                options: { sort: { name: 1 } },
            });
        }

        const county = await query.exec();

        if (!county) {
            return res.status(404).json({
                success: false,
                message: "County not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "County retrieved successfully.",
            data: county,
        });
    } catch (error) {
        console.error("Error retrieving county:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving county.",
            error: error.message,
        });
    }
};

/**
 * Update a county
 */
exports.updateCounty = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, region, state, isActive, syncCitiesRegion } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid County ID format.",
            });
        }

        const county = await County.findById(id);
        if (!county) {
            return res.status(404).json({
                success: false,
                message: "County not found.",
            });
        }

        if (name && name.trim()) {
            const trimmedName = name.trim();
            const existing = await County.findOne({
                _id: { $ne: id },
                name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
            });
            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: `County '${trimmedName}' already exists.`,
                });
            }
            county.name = trimmedName;
        }

        if (typeof region !== "undefined") {
            county.region = region;
            // Optionally update region for all associated cities as well
            if (syncCitiesRegion !== false) {
                await City.updateMany({ countyId: id }, { region });
            }
        }

        if (typeof state !== "undefined") {
            county.state = state;
        }

        if (typeof isActive === "boolean") {
            county.isActive = isActive;
        }

        await county.save();

        return res.status(200).json({
            success: true,
            message: "County updated successfully.",
            data: county,
        });
    } catch (error) {
        console.error("Error updating county:", error);
        return res.status(500).json({
            success: false,
            message: "Error updating county.",
            error: error.message,
        });
    }
};

/**
 * Delete a county
 */
exports.deleteCounty = async (req, res) => {
    try {
        const { id } = req.params;
        const { deleteCities } = req.query;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid County ID format.",
            });
        }

        const county = await County.findByIdAndDelete(id);
        if (!county) {
            return res.status(404).json({
                success: false,
                message: "County not found.",
            });
        }

        let citiesDeleted = 0;
        if (deleteCities === "true" || deleteCities === true) {
            const cityResult = await City.deleteMany({ countyId: id });
            citiesDeleted = cityResult.deletedCount || 0;
        }

        return res.status(200).json({
            success: true,
            message: "County deleted successfully.",
            data: county,
            citiesDeleted,
        });
    } catch (error) {
        console.error("Error deleting county:", error);
        return res.status(500).json({
            success: false,
            message: "Error deleting county.",
            error: error.message,
        });
    }
};

/**
 * Get all counties grouped with their cities (ideal for cascading dropdowns)
 */
exports.getCountiesWithCities = async (req, res) => {
    try {
        const { region, state } = req.query;
        const filter = { isActive: true };

        if (region) {
            filter.region = { $regex: new RegExp(`^${region.trim()}$`, "i") };
        }
        if (state) {
            filter.state = { $regex: new RegExp(`^${state.trim()}$`, "i") };
        }

        const counties = await County.find(filter)
            .sort({ region: 1, name: 1 })
            .populate({
                path: "cities",
                match: { isActive: true },
                select: "name region state",
                options: { sort: { name: 1 } },
            })
            .lean();

        return res.status(200).json({
            success: true,
            count: counties.length,
            message: "Counties with cities retrieved successfully.",
            data: counties,
        });
    } catch (error) {
        console.error("Error retrieving counties with cities:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving counties with cities.",
            error: error.message,
        });
    }
};

