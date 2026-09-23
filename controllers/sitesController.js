const axios = require('axios');
const Sites = require('../models/sitesModel');
const Officer = require('../models/officersModel');
const response = require("../services/response");
const haversine = require('haversine');
const { sitesAddSchema, sitesUpdateSchema } = require('../validatorModels/sitesValidator');
const SiteMemo = require('../models/siteMemoModel');
const { sendSiteMemoUpdatedEmail } = require('../services/emailService');
const ActiveSession = require('../models/activeStatusModel');
const Schedule = require('../models/scheduleModel');
const mongoose = require('mongoose');
const moment = require('moment-timezone');

//const GOOGLE_API_KEY = "AIzaSyAGeP0s481plfCUamvgq-K2TclHOqMb5qY"   //"AIzaSyCob0UDjFOPJJpt3LdlzINkUCEyK3UlMWA"  //process.env.GOOGLE_API_KEY;
const GOOGLE_API_KEY = "AIzaSyAGeP0s481plfCUamvgq-K2TclHOqMb5qY"

module.exports.getMaps = async (req, res) => {
    try {
        const { location, radius } = req.query;

        if (!location) {
            return res.status(400).json({
                success: false,
                message: "Location is required"
            });
        }

        if (!radius) {
            return res.status(400).json({
                success: false,
                message: "Radius is required"
            });
        }

        let latitude, longitude;
        if (!location.includes(',')) {
            const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${GOOGLE_API_KEY}`;
            const geocodeResponse = await axios.get(geocodeUrl);
            if (geocodeResponse.data.results.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid location"
                });
            }
            latitude = geocodeResponse.data.results[0].geometry.location.lat;
            longitude = geocodeResponse.data.results[0].geometry.location.lng;
        } else {
            [latitude, longitude] = location.split(',');
        }

        const googleMapsUrl = `https://maps.googleapis.com/maps/api/timezone/json?location=${latitude},${longitude}&key=${GOOGLE_API_KEY}`;
        const googlePlacesUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=${radius}&key=${GOOGLE_API_KEY}`;
        const googleGeocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`;

        const [timezoneResponse, placesResponse, geocodeResponse] = await Promise.all([
            axios.get(googleMapsUrl),
            axios.get(googlePlacesUrl),
            axios.get(googleGeocodeUrl)
        ]);

        res.status(200).json({
            success: true,
            timezone: timezoneResponse.data,
            nearbyPlaces: placesResponse.data.results,
            address: geocodeResponse.data.results[0].formatted_address
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error.message
        });
    }
};

module.exports.addSite = async (req, res) => {
    try {
        const { geofenceCenter } = req.body;

        if (geofenceCenter?.latitude && geofenceCenter?.longitude) {
            const apiKey = GOOGLE_API_KEY;
            const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${geofenceCenter.latitude},${geofenceCenter.longitude}&key=${apiKey}`;

            const response = await axios.get(url);

            if (response.data.status === "OK" && response.data.results.length > 0) {
                const result = response.data.results[0];
                const streetNumber = getAddressComponent(result, "street_number");
                const route = getAddressComponent(result, "route");

                req.body.address1 = [streetNumber, route].filter(Boolean).join(" ") || null;
                req.body.city = getAddressComponent(result, "locality");
                req.body.state = getAddressComponent(result, "administrative_area_level_1");
                req.body.postalCode = getAddressComponent(result, "postal_code");
            }
        }

        const newSite = new Sites(req.body);

        await newSite.save();

        res.status(201).json({
            success: true,
            message: "Site added successfully.",
            data: newSite,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error: error.message,
        });
    }
};

function getAddressComponent(place, type) {
    const component = place.address_components.find(c => c.types.includes(type));
    return component ? component.long_name : null;
}

module.exports.updateSite = async (req, res) => {
    try {
        const { siteId } = req.params;
        const { geofenceCenter } = req.body;

        const existingSite = await Sites.findById(siteId);

        if (!existingSite) {
            return res.status(404).json({
                success: false,
                message: "Site not found.",
                data: null,
            });
        }

        const hasMemoContentInPayload = Object.prototype.hasOwnProperty.call(req.body, 'memoContent');
        const oldMemo = existingSite.memoContent?.trim() || "";
        const newMemo = req.body.memoContent?.trim() || "";

        const isMemoChanged = hasMemoContentInPayload && oldMemo !== newMemo;

        if (geofenceCenter?.latitude && geofenceCenter?.longitude) {
            const apiKey = GOOGLE_API_KEY;
            const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${geofenceCenter.latitude},${geofenceCenter.longitude}&key=${apiKey}`;

            const response = await axios.get(url);

            if (response.data.status === "OK" && response.data.results.length > 0) {
                const result = response.data.results[0];
                const streetNumber = getAddressComponent(result, "street_number");
                const route = getAddressComponent(result, "route");

                req.body.address1 = [streetNumber, route].filter(Boolean).join(" ") || null;
                req.body.city = getAddressComponent(result, "locality");
                req.body.state = getAddressComponent(result, "administrative_area_level_1");
                req.body.postalCode = getAddressComponent(result, "postal_code");
            }
        }

        const updatedSite = await Sites.findByIdAndUpdate(siteId, req.body, { new: true });

        if (isMemoChanged) {
            await SiteMemo.deleteMany({ siteId });
            sendSiteMemoUpdatedEmail(updatedSite, newMemo).catch((err) => {
                console.error("Error sending site memo notifications:", err);
            });
        }

        res.status(200).json({
            success: true,
            message: "Site updated successfully.",
            data: updatedSite
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            error: error.message
        });
    }
};

module.exports.siteGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Sites.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Site Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Site Get Successfully.";
            response.data = getData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.getAllSites = async (req, res) => {
    try {
        const { isTemporary, isActive } = req.query;
        const matchStage = {};

        if (isTemporary !== undefined) {
            matchStage.isTemporary = isTemporary === "true";
        }

        if (isActive !== undefined && isActive !== "") {
            matchStage.isActive = isActive === "true";
        } else {
            matchStage.isActive = true;
        }

        const totalSites = await Sites.countDocuments(matchStage);

        const getData = await Sites.find(matchStage)
            .populate({
                path: 'clientId',
                select: 'companyName'
            });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Sites Not Found.";
            response.data = null;
            res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Sites Get Successfully.";
            response.data = getData;
            response.count = totalSites;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.siteGetByClientId = async (req, res) => {
    try {
        const { clientId } = req.params;

        const getData = await Sites.find({ clientId });

        if (!getData || getData.length === 0) {
            response.success = true;
            response.message = "Site Not Found.";
            response.data = null;
            return res.status(200).json(response);
        } else {
            response.success = true;
            response.message = "Sites Get Successfully.";
            response.data = getData;
            return res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        return res.status(500).json(response);
    }
}

module.exports.siteDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const deletedData = await Sites.findByIdAndDelete(_id);

        if (!deletedData || deletedData.length === 0) {
            response.success = false;
            response.message = "Site Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Site Deleted Successfully.";
            response.data = deletedData;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

module.exports.siteAndUserLocationCheck = async (req, res) => {
    try {
        const { latitude, longitude } = req.query;

        const { _id } = req.params;
        const getData = await Sites.findById(_id);

        if (!getData) {
            return res.status(404).json({
                success: false,
                message: "Site Not Found.",
                data: null
            });
        }

        const siteLatitude = getData.geofenceCenter.latitude;
        const siteLongitude = getData.geofenceCenter.longitude;
        const geofenceRadius = getData.geofenceRadius;

        if (!latitude || !longitude) {
            return res.status(400).json({
                success: false,
                message: "Latitude and longitude must be provided.",
                data: null
            });
        }

        const start = { latitude: parseFloat(latitude), longitude: parseFloat(longitude) };
        const end = { latitude: siteLatitude, longitude: siteLongitude };
        const distance = haversine(start, end, { unit: 'meter' });

        if (distance > geofenceRadius) {
            return res.status(200).json({
                success: true,
                message: "You are not at the site location.",
                distance,
                data: null
            });
        }

        return res.status(200).json({
            success: true,
            message: "You are at the site location.",
            data: getData
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};

module.exports.getAssignedSites = async (req, res) => {
    try {
        const { officerId } = req.params;

        const officer = await Officer.findById(officerId)
            .select("assignSiteIds");

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "Officer not found",
            });
        }

        const sites = await Sites.find({
            _id: { $in: officer.assignSiteIds || [] },
            isActive: true,
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Assigned sites fetched successfully",
            count: sites.length,
            data: sites,
        });

    } catch (error) {
        console.error("Error fetching assigned sites:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch assigned sites",
            error: error.message,
        });
    }
};

module.exports.getAvailableSitePosts = async (req, res) => {
    try {
        const { siteId } = req.params;
        const nearMinutes = req.query.nearMinutes === undefined
            ? 30
            : Number(req.query.nearMinutes);

        if (!mongoose.Types.ObjectId.isValid(siteId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid siteId.",
                data: null,
            });
        }

        if (!Number.isFinite(nearMinutes) || nearMinutes < 0) {
            return res.status(400).json({
                success: false,
                message: "nearMinutes must be a non-negative number.",
                data: null,
            });
        }

        const site = await Sites.findById(siteId).select("sitePost");

        if (!site) {
            return res.status(404).json({
                success: false,
                message: "Site not found.",
                data: null,
            });
        }

        const posts = [...new Set((site.sitePost || [])
            .map((post) => String(post).trim())
            .filter(Boolean))];

        if (!posts.length) {
            return res.status(200).json({
                success: true,
                message: "No site posts found.",
                count: 0,
                data: [],
            });
        }

        const now = moment.tz("America/Los_Angeles");
        // Schedules are stored as UTC timestamps representing Los Angeles wall-clock time.
        const nowDate = moment.utc(now.format("YYYY-MM-DDTHH:mm:ss")).toDate();
        const nearClockInTime = new Date(nowDate.getTime() - nearMinutes * 60 * 1000);
        const nearClockOutTime = new Date(nowDate.getTime() + nearMinutes * 60 * 1000);
        const activeSessions = await ActiveSession.find({
            clientSiteId: siteId,
            isActive: true,
        })
            .populate("clockInOutId", "post")
            .populate("clockIds", "post createdAt");

        const occupiedPosts = new Set();
        const nearClockOutPosts = new Set();

        for (const session of activeSessions) {
            const postRecord = [
                ...(session.clockIds || []),
                session.clockInOutId,
            ]
                .filter((clock) => clock?.post?.trim())
                .sort((first, second) => second.createdAt - first.createdAt)[0];
            const post = postRecord?.post?.trim();

            if (!post) continue;

            occupiedPosts.add(post.toLowerCase());

            const endingSchedule = await Schedule.findOne({
                officerId: session.userId,
                siteId,
                status: { $ne: false },
                dates: {
                    $elemMatch: {
                            endDateTime: { $gte: nearClockInTime, $lte: nearClockOutTime },
                    },
                },
            }).select("_id");

            if (endingSchedule) {
                nearClockOutPosts.add(post.toLowerCase());
            }
        }

        const availablePosts = posts.filter((post) => {
            const normalizedPost = post.toLowerCase();
            return !occupiedPosts.has(normalizedPost) || nearClockOutPosts.has(normalizedPost);
        });

        return res.status(200).json({
            success: true,
            message: "Available site posts fetched successfully.",
            count: availablePosts.length,
            nearMinutes,
            currentTime: now.format(),
            data: availablePosts,
        });
    } catch (error) {
        console.error("Error fetching available site posts:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch available site posts.",
            error: error.message,
            data: null,
        });
    }
};