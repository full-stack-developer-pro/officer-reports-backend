const TourStopScan = require("../models/tourStopCheckInOutModel");
const TourStop = require("../models/officerTourStopModel");
const Site = require("../models/sitesModel");
const mongoose = require("mongoose");

function haversineDistance(lat1, lon1, lat2, lon2) {
    const toRad = angle => (angle * Math.PI) / 180;
    const R = 6371;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c * 1000;
}

module.exports.checkInScan = async (req, res) => {
    try {
        const { clientSiteId, tourStopId, latitude, longitude } = req.body;
        const userId = req.info._id;

        const codeData = await TourStop.findOne({ _id: tourStopId });

        if (!codeData) {
            return res.status(404).json({
                success: true,
                message: "QR Code you scanned was not found.",
                data: null
            });
        }

        const tourData = await TourStop.findOne({ _id: tourStopId, clientSiteId });

        if (!tourData) {
            return res.status(400).json({
                success: true,
                message: "QR Code you scanned that is from different site.",
                data: null
            });
        }

        const siteData = await Site.findOne({ _id: clientSiteId });
        if (!siteData || !siteData.geofenceCenter) {
            return res.status(404).json({
                success: false,
                message: "Site data not found.",
                data: null
            });
        }

        const { latitude: centerLat, longitude: centerLon } = siteData.geofenceCenter;
        if (!centerLat || !centerLon) {
            return res.status(400).json({
                success: false,
                message: "Invalid coordinates for the site.",
                data: null
            });
        }

        const locationDistance = haversineDistance(latitude, longitude, centerLat, centerLon);

        if (siteData.geofenceRadius && locationDistance > siteData.geofenceRadius) {
            return res.status(400).json({
                success: false,
                message: `You can not check in from this location. Please check in at the site location.`,
                data: null
            });
        }

        let locationRating;
        if (locationDistance <= 50) {
            locationRating = "VeryGood";
        } else if (locationDistance <= 100) {
            locationRating = "Good";
        } else if (locationDistance <= 200) {
            locationRating = "Average";
        } else {
            locationRating = "Poor";
        }

        const reportData = new TourStopScan({
            userId,
            clientSiteId,
            tourStopId,
            latitude,
            longitude,
            locationDistance: Number(locationDistance.toFixed(2)),
            locationRating
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Tour Stop Check-In Successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.getAllTourCheckIn = async (req, res) => {
    try {
        const page = req.query.page ? parseInt(req.query.page, 10) : null;
        const limit = req.query.limit ? parseInt(req.query.limit, 10) : null;
        const hasPagination = Number.isInteger(page) && Number.isInteger(limit) && page > 0 && limit > 0;

        const baseQuery = TourStopScan.find()
            .sort({ createdAt: -1 })
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "tourStopId",
                select: "tourStopName typeName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            });

        const getDataQuery = hasPagination ? baseQuery.skip((page - 1) * limit).limit(limit) : baseQuery;

        const [getData, totalRecords] = await Promise.all([
            getDataQuery.exec(),
            TourStopScan.countDocuments()
        ]);

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: [],
                totalRecords,
                ...(hasPagination ? { page, limit, totalPages: Math.ceil(totalRecords / limit) } : {})
            });
        }

        return res.status(200).json({
            success: true,
            message: "Data retrieved successfully.",
            data: getData,
            totalRecords,
            ...(hasPagination ? { page, limit, totalPages: Math.ceil(totalRecords / limit) } : {})
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.getTourCheckIn = async (req, res) => {
    try {
        const { id } = req.params;
        const getData = await TourStopScan.findById(id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "tourStopId",
                select: "tourStopName typeName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            });

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.getAllUserTourCheckIn = async (req, res) => {
    try {
        const userId = req.info._id;
        const siteId = req.params.siteId;
        const getData = await TourStopScan.find({ userId, clientSiteId: siteId })
            .sort({ createdAt: -1 })
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "tourStopId",
                select: "tourStopName typeName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            });

        const totalRecords = getData.length;

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Data retrieved successfully.",
                data: getData,
                totalRecords
            });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.filterTourCheckIn = async (req, res) => {
    try {
        const { userId, clientId, clientSiteId, tourStopId, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (userId) {
            matchStage.userId = new mongoose.Types.ObjectId(userId);
        }

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (tourStopId) {
            matchStage.tourStopId = new mongoose.Types.ObjectId(tourStopId);
        }

        if (fromDate && toDate) {
            matchStage.createdAt = {
                $gte: new Date(new Date(fromDate).setHours(23, 59, 59, 999)),
                $lte: new Date(new Date(toDate).setHours(23, 59, 59, 999)),
            };
        } else if (fromDate) {
            matchStage.createdAt = { $gte: new Date(fromDate) };
        } else if (toDate) {
            matchStage.createdAt = { $lte: new Date(toDate) };
        }


        pipeline.push({ $match: matchStage });

        pipeline.push({
            $lookup: {
                from: 'sites',
                localField: 'clientSiteId',
                foreignField: '_id',
                as: 'siteDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$siteDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'clients',
                localField: 'siteDetails.clientId',
                foreignField: '_id',
                as: 'clientDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$clientDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        if (clientId) {
            pipeline.push({
                $match: { 'siteDetails.clientId': new mongoose.Types.ObjectId(clientId) }
            });
        }

        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'userId',
                foreignField: '_id',
                as: 'officerDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$officerDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'tourstops',
                localField: 'tourStopId',
                foreignField: '_id',
                as: 'tourDetails'
            }
        });
        pipeline.push({
            $unwind: {
                path: '$tourDetails',
                preserveNullAndEmptyArrays: true
            }
        });
        pipeline.push({
            $project: {
                _id: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'tourDetails.tourStopName': 1,
                'tourDetails.typeName': 1,
                locationDistance: 1,
                locationRating: 1,
                locationAccuracy: 1,
                isSync: 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        pipeline.push({ $sort: { createdAt: -1 } });

        const tourStopCheckInReports = await TourStopScan.aggregate(pipeline);

        const reportsCount = tourStopCheckInReports.length;

        res.status(200).json({ success: true, message: "filtered Successfully", data: { tourStopCheckInReports, reportsCount } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};
