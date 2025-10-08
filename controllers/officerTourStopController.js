const TourStop = require("../models/officerTourStopModel");
const response = require("../services/response");
const QRCode = require('qrcode');


module.exports.addTourStop = async (req, res) => {
    try {
        const { clientSiteId, tourStopName, officerMessage, placementInstructions, typeName, emailSendToClient } = req.body;

        const addData = new TourStop({
            clientSiteId,
            tourStopName,
            officerMessage,
            placementInstructions,
            typeName,
            emailSendToClient
        });

        const savedData = await addData.save();

        if (typeName === 'QRCode') {
            const objectId = savedData._id.toString(); 

            try {
                const qrCode = await QRCode.toDataURL(objectId); 
                savedData.qrCode = qrCode; 
                await savedData.save(); 
            } catch (qrError) {
                return res.status(500).json({
                    success: false,
                    message: "Error generating QR Code.",
                    data: null
                });
            }
        }

        return res.status(201).json({
            success: true,
            message: "Tour Stop added successfully.",
            data: savedData
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null
        });
    }
};


module.exports.updateTourStop = async (req, res) => {
    try {
        const { id } = req.params;
        const { tourStopName, officerMessage, placementInstructions, typeName } = req.body;

        const updatedData = await TourStop.findByIdAndUpdate(
            id,
            { tourStopName, officerMessage, placementInstructions, typeName },
            { new: true, runValidators: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "Data not found.",
                data: null,
            });
        }

        if (typeName === 'QRCode') {
            const objectId = updatedData._id.toString();
            try {
                const qrCode = await QRCode.toDataURL(objectId); 
                updatedData.qrCode = qrCode; 
                await updatedData.save(); 

                const updatedWithQrCode = await TourStop.findById(updatedData._id);
                
                return res.status(200).json({
                    success: true,
                    message: "Data updated successfully.",
                    data: updatedWithQrCode 
                });
            } catch (qrError) {
                return res.status(500).json({
                    success: false,
                    message: "Error generating QR Code.",
                    data: null
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: "Data updated successfully.",
            data: updatedData 
        });
    } catch (error) {
        console.error('Tour Stop update error:', error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};

module.exports.tourStopGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await TourStop.findById(_id);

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

module.exports.getAllTourStops = async (req, res) => {
    try {
        const { clientSiteId } = req.params;
        const getData = await TourStop.find({clientSiteId: clientSiteId});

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

module.exports.tourStopDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await TourStop.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Data Deleted Successfully.";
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

module.exports.getAllForDownload = async (req, res) => {
    try {
        const { clientSiteId } = req.params;
        const getData = await TourStop.find({clientSiteId: clientSiteId})
                        .populate({
                            path: "clientSiteId",
                            select: "siteName"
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