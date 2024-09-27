const axios = require('axios');
const Sites = require('../models/sitesModel');
const response = require("../services/response");
const { sitesAddSchema, sitesUpdateSchema } = require('../validatorModels/sitesValidator');

//const GOOGLE_API_KEY = "AIzaSyAGeP0s481plfCUamvgq-K2TclHOqMb5qY"   //"AIzaSyCob0UDjFOPJJpt3LdlzINkUCEyK3UlMWA"  //process.env.GOOGLE_API_KEY;
const GOOGLE_API_KEY = "AIzaSyCob0UDjFOPJJpt3LdlzINkUCEyK3UlMWA" 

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
    const { siteId } = req.params;
    const { error, value } = sitesUpdateSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            success: false,
            message: error.details[0].message,
            data: null
        });
    }
    try {
        const updatedSite = await Sites.findByIdAndUpdate(siteId, value, { new: true });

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
