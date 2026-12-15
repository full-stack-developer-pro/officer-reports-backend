const axios = require('axios');
const Sites = require('../models/sitesModel');
const Officer = require('../models/officersModel');
const response = require("../services/response");
const haversine = require('haversine');
const { sitesAddSchema, sitesUpdateSchema } = require('../validatorModels/sitesValidator');
const SiteMemo = require('../models/siteMemoModel');
const SiteVisitModel = require('../models/siteVisitModel');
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
        const { isTemporary, isActive, isVisited, isSubContractorSite } = req.query;
        const matchStage = {};

        if (isTemporary !== undefined) {
            matchStage.isTemporary = isTemporary === "true";
        }

        if (isSubContractorSite !== undefined && isSubContractorSite !== "") {
            matchStage.isSubContractorSite = isSubContractorSite === "true";
        }

        if (isVisited !== undefined && isVisited !== "") {
            const visitedSiteIds = await SiteVisitModel.distinct("siteId");
            matchStage._id = isVisited === "true"
                ? { $in: visitedSiteIds }
                : { $nin: visitedSiteIds };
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

module.exports.getSiteScheduleCoverage = async (req, res) => {
    try {
        const { siteId } = req.params;
        const { startDate, endDate } = req.query;

        if (!mongoose.Types.ObjectId.isValid(siteId)) {
            return res.status(400).json({
                success: false,
                message: "Valid siteId is required.",
                data: null,
            });
        }

        const site = await Sites.findById(siteId)
            .select("siteName clientId scheduleRequirements")
            .lean();

        if (!site) {
            return res.status(404).json({
                success: false,
                message: "Site not found.",
                data: null,
            });
        }

        const tz = "America/Los_Angeles";
        const defaultStart = moment().tz(tz).startOf("isoWeek");
        const defaultEnd = defaultStart.clone().endOf("isoWeek");

        const firstPeriod = Array.isArray(site.scheduleRequirements) && site.scheduleRequirements.length > 0
            ? site.scheduleRequirements[0]
            : null;

        const rangeStart = startDate && moment(startDate).isValid()
            ? moment.utc(startDate).startOf("day")
            : (firstPeriod?.startDate
                ? moment.utc(firstPeriod.startDate).startOf("day")
                : moment.utc(defaultStart.format("YYYY-MM-DD")).startOf("day"));

        const rangeEnd = endDate && moment(endDate).isValid()
            ? moment.utc(endDate).endOf("day")
            : (startDate && moment(startDate).isValid()
                ? rangeStart.clone().add(6, "days").endOf("day")
                : (firstPeriod && !firstPeriod.isOngoing && firstPeriod.endDate
                    ? moment.utc(firstPeriod.endDate).endOf("day")
                    : moment.utc(defaultEnd.format("YYYY-MM-DD")).endOf("day")));

        const safeEnd = rangeEnd.isBefore(rangeStart)
            ? rangeStart.clone().endOf("day")
            : rangeEnd;

        const maxEnd = rangeStart.clone().add(30, "days").endOf("day");
        const finalEnd = safeEnd.isAfter(maxEnd) ? maxEnd : safeEnd;

        const rangeStartStr = rangeStart.format("YYYY-MM-DD");
        const rangeEndStr = finalEnd.format("YYYY-MM-DD");

        const schedules = await Schedule.find({
            siteId,
            status: { $ne: false },
            officerId: { $ne: null },
            "dates.startDateTime": { $lte: finalEnd.clone().add(1, "day").toDate() },
            "dates.endDateTime": { $gte: rangeStart.toDate() },
        })
            .select("officerId dates")
            .populate("officerId", "firstName lastName userName")
            .lean();

        const assignedMap = {};
        schedules.forEach((sched) => {
            if (!sched.officerId) return;
            const officerIdStr = String(sched.officerId._id || sched.officerId);
            const officerName =
                [sched.officerId.firstName, sched.officerId.lastName]
                    .filter(Boolean)
                    .join(" ") ||
                sched.officerId.userName ||
                "Officer";

            (sched.dates || []).forEach((d) => {
                if (!d.startDateTime || !d.endDateTime) return;
                const dateStr = moment.utc(d.date || d.startDateTime).format("YYYY-MM-DD");
                if (dateStr < rangeStartStr || dateStr > rangeEndStr) return;

                const slotStart = moment.utc(d.startDateTime).format("HH:mm");
                const slotEnd = moment.utc(d.endDateTime).format("HH:mm");
                const key = `${dateStr}|${slotStart}|${slotEnd}`;

                if (!assignedMap[key]) assignedMap[key] = new Map();
                assignedMap[key].set(officerIdStr, {
                    id: officerIdStr,
                    name: officerName,
                });
            });
        });

        const requirements = Array.isArray(site.scheduleRequirements)
            ? site.scheduleRequirements
            : [];

        const dailyCoverage = [];
        const ruleCoverage = [];
        let totalRequiredSlots = 0;
        let totalAssignedSlots = 0;
        let totalLeftSlots = 0;

        requirements.forEach((period) => {
            const pStart = period.startDate
                ? moment.utc(period.startDate).format("YYYY-MM-DD")
                : null;
            const pEnd = period.endDate
                ? moment.utc(period.endDate).format("YYYY-MM-DD")
                : null;

            (period.rules || []).forEach((rule) => {
                const ruleDays = Array.isArray(rule.days) ? rule.days : [];
                if (ruleDays.length === 0) return;

                (rule.shifts || []).forEach((shift) => {
                    const required = Number(shift.officersRequired) || 1;
                    const uniqueOfficers = new Map();
                    let minAssigned = Infinity;
                    let maxAssigned = 0;
                    let maxLeft = 0;
                    let matchingDaysCount = 0;

                    const dCurr = rangeStart.clone();
                    while (dCurr.isSameOrBefore(finalEnd, "day")) {
                        const dateStr = dCurr.format("YYYY-MM-DD");
                        const dayName = dCurr.format("dddd");

                        const inPeriod =
                            (!pStart || dateStr >= pStart) &&
                            (period.isOngoing || !pEnd || dateStr <= pEnd);

                        if (inPeriod && ruleDays.includes(dayName)) {
                            matchingDaysCount++;
                            const key = `${dateStr}|${shift.startTime}|${shift.endTime}`;
                            const assignedOfficers = assignedMap[key]
                                ? Array.from(assignedMap[key].values())
                                : [];
                            const assigned = assignedOfficers.length;
                            const left = Math.max(0, required - assigned);

                            assignedOfficers.forEach((o) => uniqueOfficers.set(o.id, o));
                            if (assigned < minAssigned) minAssigned = assigned;
                            if (assigned > maxAssigned) maxAssigned = assigned;
                            if (left > maxLeft) maxLeft = left;

                            totalRequiredSlots += required;
                            totalAssignedSlots += Math.min(required, assigned);
                            totalLeftSlots += left;

                            dailyCoverage.push({
                                date: dateStr,
                                day: dayName,
                                startTime: shift.startTime,
                                endTime: shift.endTime,
                                required,
                                assigned,
                                left,
                                assignedOfficers,
                            });
                        }

                        dCurr.add(1, "day");
                    }

                    if (matchingDaysCount > 0) {
                        ruleCoverage.push({
                            periodStartDate: pStart,
                            periodEndDate: pEnd,
                            isOngoing: Boolean(period.isOngoing || !pEnd),
                            days: ruleDays,
                            startTime: shift.startTime,
                            endTime: shift.endTime,
                            required,
                            minAssigned: minAssigned === Infinity ? 0 : minAssigned,
                            maxAssigned,
                            left: maxLeft,
                            matchingDaysCount,
                            assignedOfficers: Array.from(uniqueOfficers.values()),
                        });
                    }
                });
            });
        });

        return res.status(200).json({
            success: true,
            message: "Site schedule coverage fetched successfully.",
            data: {
                site: {
                    _id: site._id,
                    siteName: site.siteName,
                    scheduleRequirements: requirements,
                },
                range: {
                    startDate: rangeStartStr,
                    endDate: rangeEndStr,
                },
                totals: {
                    totalRequiredSlots,
                    totalAssignedSlots,
                    totalLeftSlots,
                },
                ruleCoverage,
                dailyCoverage,
            },
        });
    } catch (error) {
        console.error("Error fetching site schedule coverage:", error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null,
        });
    }
};