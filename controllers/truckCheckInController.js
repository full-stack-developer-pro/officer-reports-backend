// const TruckCheckIn = require("../models/truckCheckInModel");
// const response = require("../services/response");

// module.exports.temperatureLogCreate = async (req, res) => {
//     try {
//         const { clientId, clientSiteId, company, inDate, inDriver, userId, LPNumber, temperature,  
//             userName, officerFullName, siteName, clientName, fuelLevel, humidity, CO2Level } = req.body;

//         const reportData = new TruckCheckIn({
//             equipmentTypeId, 
//             equipmentId, 
//             equipmentTypeName, 
//             adminId, 
//             clientId, 
//             userId, 
//             clientSiteId, 
//             temperature,  
//             userName, 
//             officerFullName, 
//             siteName, 
//             clientName, 
//             fuelLevel, 
//             humidity, 
//             CO2Level
//         });

//         const savedData = await reportData.save();

//         return res.status(201).json({ success: true, message: "temperature log added successfully", data: savedData });
//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
//     }
// };


module.exports.temperatureLogGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await TemperatureLog.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Get Successfully.";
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

module.exports.getAllTemperatureLog = async (req, res) => {
    try {
        const getData = await TemperatureLog.find();

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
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

module.exports.temperatureLogDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await TemperatureLog.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Deleted Successfully.";
            response.data = Data;
            res.status(200).json(response);
        }
    } catch (error) {
        response.success = false;
        response.message = "Internal Server Error";
        response.data = null;
        res.status(500).json(response);
    }
}

