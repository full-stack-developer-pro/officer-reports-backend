const TruckCheckIn = require("../models/truckCheckInModel");
const response = require("../services/response");

module.exports.truckCheckInCreate = async (req, res) => {
    try {
        const { clientId, clientSiteId, company, inDate, inDriver, userId, LPNumber, tractorNumber,
            VIN, inSealNumber, inTrailerNumber, dockBayNumber } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const reportData = new TruckCheckIn({
            clientId,
            clientSiteId,
            company,
            inDate,
            inDriver,
            userId,
            LPNumber,
            tractorNumber,
            VIN,
            inSealNumber,
            inTrailerNumber,
            dockBayNumber,
            attachments: attachmentsPaths
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "truck check in detail added successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.truckCheckInGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await TruckCheckIn.findById(_id);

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

module.exports.getAllTruckCheckIn = async (req, res) => {
    try {
        const getData = await TruckCheckIn.find();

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


module.exports.truckCheckOut = async (req, res) => {
    try {
        const { id } = req.params;  
        const { outDriver, outNotes, outSealNumber, outTrailerNumber } = req.body;

        const originalCheckIn = await TruckCheckIn.findById(id);
        if (!originalCheckIn) {
            return res.status(404).json({ success: false, message: "data not found", data: null });
        }

        const newCheckIn = new TruckCheckIn({
            clientId: originalCheckIn.clientId,
            clientSiteId: originalCheckIn.clientSiteId,
            company: originalCheckIn.company,
            inDate: originalCheckIn.inDate,
            inDriver: originalCheckIn.inDriver,
            userId: originalCheckIn.userId,
            LPNumber: originalCheckIn.LPNumber,
            tractorNumber: originalCheckIn.tractorNumber,
            VIN: originalCheckIn.VIN,
            inSealNumber: originalCheckIn.inSealNumber,
            inTrailerNumber: originalCheckIn.inTrailerNumber,
            dockBayNumber: originalCheckIn.dockBayNumber,
            attachments: originalCheckIn.attachments,
            
       
            outDriver,
            outNotes,
            outSealNumber,
            outTrailerNumber,
            isOut: true,
            outDate: new Date
        });


        const savedData = await newCheckIn.save();

        return res.status(201).json({ success: true, message: "Truck checked Out.", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.truckCheckInAndOutDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await TruckCheckIn.findByIdAndDelete(_id);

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


module.exports.getAllTruckLogsByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const getData = await TruckCheckIn.find({ userId: userId });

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
