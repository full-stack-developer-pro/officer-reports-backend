const axios = require('axios');
const Sites = require('../models/sitesModel');
const response = require("../services/response");
const haversine = require('haversine');
const { sitesAddSchema, sitesUpdateSchema } = require('../validatorModels/sitesValidator');

//const GOOGLE_API_KEY = "AIzaSyAGeP0s481plfCUamvgq-K2TclHOqMb5qY"   //"AIzaSyCob0UDjFOPJJpt3LdlzINkUCEyK3UlMWA"  //process.env.GOOGLE_API_KEY;
const GOOGLE_API_KEY = "AIzaSyAGeP0s481plfCUamvgq-K2TclHOqMb5qY" 

// module.exports.addSite = async (req, res) => {
//     const { error, value } = sitesAddSchema.validate(req.body);

//     if (error) {
//         return res.status(400).json({
//             success: false,
//             message: error.details[0].message,
//             data: null
//         });
//     }

//     try {
//         if (value.startingAddress) {
//             const address = value.startingAddress;
//             const geoCodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${GOOGLE_API_KEY}`;
            
//             const geoResponse = await axios.get(geoCodeUrl);
//             console.log("geoResponse:", geoResponse)
//             const geoData = geoResponse.data;
//             console.log("geoData:", geoData)

//             if (geoData.status === 'OK') {
//                 const location = geoData.results[0].geometry.location;
//                 value.siteLatitude = location.lat;
//                 value.siteLongitude = location.lng;
//             } else {
//                 return res.status(400).json({
//                     success: false,
//                     message: 'Unable to fetch geolocation for the provided address.',
//                     data: null
//                 });
//             }
//         }

//         const newSite = new Sites(value);

//         await newSite.save();

//         res.status(201).json({
//             success: true,
//             message: 'Site added successfully.',
//             data: newSite
//         });
//     } catch (err) {
//         res.status(500).json({
//             success: false,
//             message: 'Internal Server Error.',
//             error: err.message
//         });
//     }
// };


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
    const { error, value } = sitesAddSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
            data: null
        });
    }

    try {
        const newSite = new Sites(value);

        await newSite.save();

        res.status(201).json({
            success: true,
            message: 'Site added successfully.',
            data: newSite
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Internal Server Error.',
            error: err.message
        });
    }
};

module.exports.updateSite = async (req, res) => {
    try {
    const { siteId } = req.params;

    const { 
        tourTrackingEnabled, restrictSignInGeo, restrictSignInGeoMobile, DARApprovalRequired, DAREditable, 
        DAREmail, displayName, geofenceDefinition, geofenceTypeId, IRApprovalRequired, 
        IREditable, payrollEnabled, incidentEnabled, incidentEditable, dailyActivityEnabled, 
        dailyActivityEditable, dailyActivityEmail, fieldInspectionEnabled, tourStopScansEmail, 
        tourException, landlineOnly, checkTourTrackerScanActivity, checkForClockIn, 
        checkForClockOut, assignedSupervisor, incidentTypeListId, maintenanceTypeListId, 
        equipmentTypeListId, OTTEnabled, observationTypeListId, parkingViolationTypeListId, 
        visitorIdTypeListId, QBCustomerID, QBModified, geofenceRadius, geofenceCenter, 
        reportingEnabled, schedulingEnabled, HIPAACompliant, siteRequireHIPAACompliance, 
        SRApprovalRequired, SREditable, siteName, startingAddress, timeZoneId, timeZoneName, 
        tourStopTimeToSendDaily, clockInWindowAfter, clockInWindowBefore, clockOutWindowAfter, 
        clockOutWindowBefore, scansCheckInterval, minimumScanCount, minimumStopsScanned, 
        landline1, landline2, phoneClockInOutOnly, smsToSupervisor, sendGeoFenceAlert} = req.body;

        const updatedSite = await Sites.findByIdAndUpdate(siteId, { 
            tourTrackingEnabled, restrictSignInGeo, restrictSignInGeoMobile, DARApprovalRequired, DAREditable, 
            DAREmail, displayName, geofenceDefinition, geofenceTypeId, IRApprovalRequired, 
            IREditable, payrollEnabled, incidentEnabled, incidentEditable, dailyActivityEnabled, 
            dailyActivityEditable, dailyActivityEmail, fieldInspectionEnabled, tourStopScansEmail, 
            tourException, landlineOnly, checkTourTrackerScanActivity, checkForClockIn, 
            checkForClockOut, assignedSupervisor, incidentTypeListId, maintenanceTypeListId, 
            equipmentTypeListId, OTTEnabled, observationTypeListId, parkingViolationTypeListId, 
            visitorIdTypeListId, QBCustomerID, QBModified, geofenceRadius, geofenceCenter, 
            reportingEnabled, schedulingEnabled, HIPAACompliant, siteRequireHIPAACompliance, 
            SRApprovalRequired, SREditable, siteName, startingAddress, timeZoneId, timeZoneName, 
            tourStopTimeToSendDaily, clockInWindowAfter, clockInWindowBefore, clockOutWindowAfter, 
            clockOutWindowBefore, scansCheckInterval, minimumScanCount, minimumStopsScanned, 
            landline1, landline2, phoneClockInOutOnly, smsToSupervisor, sendGeoFenceAlert} , { new: true });

        if (!updatedSite) {
            return res.status(404).json({
                success: false,
                message: 'Site not found.',
                data: null
            });
        }
        res.status(200).json({
            success: true,
            message: 'Site updated successfully.',
            data: updatedSite
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: 'Internal Server Error.',
            error: err.message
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
        const getData = await Sites.find()
        .populate({
            path: 'clientId',
            select: 'companyName'
        });

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Sites Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Sites Get Successfully.";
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

module.exports.siteGetByClientId = async (req, res) => {
    try {
        const { clientId } = req.params;

        const getData = await Sites.find({clientId});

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

