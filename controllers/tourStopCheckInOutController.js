 const TourStopScan = require("../models/tourStopCheckInOutModel");
 const TourStop = require("../models/officerTourStopModel");
 const Site = require("../models/sitesModel");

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
        const { clientSiteId, tourStopId, latitude, longitude, timeZone, locationAccuracy } = req.body;
        const userId = req.info._id;

        const codeData = await TourStop.findOne({ _id: tourStopId });

        if (!codeData) {
            return res.status(404).json({
                success: true,
                message: "QR Code you scanned was not found.",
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
            locationDistance,
            locationRating,
            locationAccuracy,
            timeZone
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Tour Stop Check-In Successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};