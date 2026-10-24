const mongoose = require("mongoose");
const City = require("../models/cityModel");
const County = require("../models/countyModel");

/**
 * Helper to resolve county ObjectId from either an ID or name
 */
const resolveCounty = async (countyIdentifier) => {
    if (!countyIdentifier) return null;

    if (mongoose.Types.ObjectId.isValid(countyIdentifier)) {
        return await County.findById(countyIdentifier);
    }

    return await County.findOne({
        name: { $regex: new RegExp(`^${countyIdentifier.trim()}$`, "i") },
    });
};

/**
 * Create a new City
 */
exports.createCity = async (req, res) => {
    try {
        const { name, countyId, county, region, state, isActive } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "City name is required.",
            });
        }

        const targetCountyIdentifier = countyId || county;
        if (!targetCountyIdentifier) {
            return res.status(400).json({
                success: false,
                message: "County ID or County name is required.",
            });
        }

        const foundCounty = await resolveCounty(targetCountyIdentifier);
        if (!foundCounty) {
            return res.status(404).json({
                success: false,
                message: "Referenced County not found.",
            });
        }

        const trimmedName = name.trim();

        // Check if city already exists in the same county (case-insensitive)
        const existing = await City.findOne({
            countyId: foundCounty._id,
            name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: `City '${trimmedName}' already exists in ${foundCounty.name}.`,
                data: existing,
            });
        }

        const city = await City.create({
            name: trimmedName,
            countyId: foundCounty._id,
            region: region || foundCounty.region || "Southern California",
            state: state || foundCounty.state || "California",
            isActive: typeof isActive === "boolean" ? isActive : true,
        });

        const populatedCity = await City.findById(city._id).populate(
            "countyId",
            "name region state"
        );

        return res.status(201).json({
            success: true,
            message: "City created successfully.",
            data: populatedCity,
        });
    } catch (error) {
        console.error("Error creating city:", error);
        return res.status(500).json({
            success: false,
            message: "Error creating city.",
            error: error.message,
        });
    }
};

/**
 * Get all cities with search, filter, and pagination
 */
exports.getAllCities = async (req, res) => {
    try {
        const { search, name, countyId, county, region, state, isActive } = req.query;
        const page = req.query.page ? parseInt(req.query.page, 10) : null;
        const limit = req.query.limit ? parseInt(req.query.limit, 10) : null;

        const filter = {};

        const searchKeyword = search || name;
        if (searchKeyword) {
            filter.name = { $regex: searchKeyword.trim(), $options: "i" };
        }

        const countyIdentifier = countyId || county;
        if (countyIdentifier) {
            if (mongoose.Types.ObjectId.isValid(countyIdentifier)) {
                filter.countyId = countyIdentifier;
            } else {
                const foundCounty = await County.findOne({
                    name: { $regex: new RegExp(`^${countyIdentifier.trim()}$`, "i") },
                });
                if (foundCounty) {
                    filter.countyId = foundCounty._id;
                } else {
                    return res.status(200).json({
                        success: true,
                        message: "Cities retrieved successfully.",
                        data: [],
                        pagination: null,
                    });
                }
            }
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

        let query = City.find(filter)
            .sort({ name: 1 })
            .populate("countyId", "name region state isActive");

        if (page && limit) {
            query = query.skip((page - 1) * limit).limit(limit);
        }

        const [cities, total] = await Promise.all([
            query.exec(),
            City.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            message: "Cities retrieved successfully.",
            data: cities,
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
        console.error("Error retrieving cities:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving cities.",
            error: error.message,
        });
    }
};

/**
 * Get a single city by ID
 */
exports.getCityById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid City ID format.",
            });
        }

        const city = await City.findById(id).populate(
            "countyId",
            "name region state isActive"
        );

        if (!city) {
            return res.status(404).json({
                success: false,
                message: "City not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "City retrieved successfully.",
            data: city,
        });
    } catch (error) {
        console.error("Error retrieving city:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving city.",
            error: error.message,
        });
    }
};

/**
 * Get all cities for a specific county by County ID or County Name
 */
exports.getCitiesByCounty = async (req, res) => {
    try {
        const { countyId } = req.params;
        const { search, isActive } = req.query;

        const foundCounty = await resolveCounty(countyId);
        if (!foundCounty) {
            return res.status(404).json({
                success: false,
                message: "County not found.",
            });
        }

        const filter = { countyId: foundCounty._id };

        if (search) {
            filter.name = { $regex: search.trim(), $options: "i" };
        }

        if (typeof isActive !== "undefined" && isActive !== "") {
            filter.isActive = isActive === "true" || isActive === true;
        }

        const cities = await City.find(filter).sort({ name: 1 });

        return res.status(200).json({
            success: true,
            county: {
                _id: foundCounty._id,
                name: foundCounty.name,
                region: foundCounty.region,
                state: foundCounty.state,
            },
            count: cities.length,
            message: `Cities for ${foundCounty.name} retrieved successfully.`,
            data: cities,
        });
    } catch (error) {
        console.error("Error retrieving cities by county:", error);
        return res.status(500).json({
            success: false,
            message: "Error retrieving cities by county.",
            error: error.message,
        });
    }
};

/**
 * Update a city
 */
exports.updateCity = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, countyId, county, region, state, isActive } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid City ID format.",
            });
        }

        const city = await City.findById(id);
        if (!city) {
            return res.status(404).json({
                success: false,
                message: "City not found.",
            });
        }

        let targetCountyId = city.countyId;
        const targetCountyIdentifier = countyId || county;

        if (targetCountyIdentifier) {
            const foundCounty = await resolveCounty(targetCountyIdentifier);
            if (!foundCounty) {
                return res.status(404).json({
                    success: false,
                    message: "Referenced County not found.",
                });
            }
            targetCountyId = foundCounty._id;
            city.countyId = targetCountyId;
            if (!region) {
                city.region = foundCounty.region;
            }
        }

        const targetName = (name && name.trim()) || city.name;

        // Check if new name or county conflicts with existing city
        const duplicate = await City.findOne({
            _id: { $ne: id },
            countyId: targetCountyId,
            name: { $regex: new RegExp(`^${targetName}$`, "i") },
        });

        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: `City '${targetName}' already exists in this county.`,
            });
        }

        city.name = targetName;

        if (typeof region !== "undefined") {
            city.region = region;
        }

        if (typeof state !== "undefined") {
            city.state = state;
        }

        if (typeof isActive === "boolean") {
            city.isActive = isActive;
        }

        await city.save();

        const updatedCity = await City.findById(city._id).populate(
            "countyId",
            "name region state isActive"
        );

        return res.status(200).json({
            success: true,
            message: "City updated successfully.",
            data: updatedCity,
        });
    } catch (error) {
        console.error("Error updating city:", error);
        return res.status(500).json({
            success: false,
            message: "Error updating city.",
            error: error.message,
        });
    }
};

/**
 * Delete a city
 */
exports.deleteCity = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid City ID format.",
            });
        }

        const city = await City.findByIdAndDelete(id);
        if (!city) {
            return res.status(404).json({
                success: false,
                message: "City not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "City deleted successfully.",
            data: city,
        });
    } catch (error) {
        console.error("Error deleting city:", error);
        return res.status(500).json({
            success: false,
            message: "Error deleting city.",
            error: error.message,
        });
    }
};

/**
 * Bulk create cities for a county
 */
exports.bulkCreateCities = async (req, res) => {
    try {
        const { countyId, county, cities, region, state } = req.body;

        const targetCountyIdentifier = countyId || county;
        if (!targetCountyIdentifier) {
            return res.status(400).json({
                success: false,
                message: "County ID or County name is required.",
            });
        }

        const foundCounty = await resolveCounty(targetCountyIdentifier);
        if (!foundCounty) {
            return res.status(404).json({
                success: false,
                message: "Referenced County not found.",
            });
        }

        if (!Array.isArray(cities) || cities.length === 0) {
            return res.status(400).json({
                success: false,
                message: "An array of cities is required.",
            });
        }

        const targetRegion = region || foundCounty.region || "Southern California";
        const targetState = state || foundCounty.state || "California";

        let createdCount = 0;
        let existingCount = 0;
        const createdCities = [];

        for (const item of cities) {
            const cityName = typeof item === "string" ? item.trim() : item.name?.trim();
            if (!cityName) continue;

            const existing = await City.findOne({
                countyId: foundCounty._id,
                name: { $regex: new RegExp(`^${cityName}$`, "i") },
            });

            if (!existing) {
                const newCity = await City.create({
                    name: cityName,
                    countyId: foundCounty._id,
                    region: targetRegion,
                    state: targetState,
                    isActive: true,
                });
                createdCities.push(newCity);
                createdCount++;
            } else {
                existingCount++;
            }
        }

        return res.status(201).json({
            success: true,
            message: `Bulk creation complete. ${createdCount} created, ${existingCount} already existed.`,
            data: {
                county: foundCounty.name,
                createdCount,
                existingCount,
                createdCities,
            },
        });
    } catch (error) {
        console.error("Error bulk creating cities:", error);
        return res.status(500).json({
            success: false,
            message: "Error bulk creating cities.",
            error: error.message,
        });
    }
};
