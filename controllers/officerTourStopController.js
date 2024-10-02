const TourStop = require("../models/officerTourStopModel");
const response = require("../services/response");

module.exports.addTourStop = async (req, res) => {
    try {
        const { clientSiteId, tourStopName, officerMessage, placementInstructions, typeName   } = req.body;

        const addData = new TourStop({
            clientSiteId, 
            tourStopName, 
            officerMessage, 
            placementInstructions, 
            typeName
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Tour Stop added successfully.",
            data: savedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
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
                message: "data not found.",
                data: null,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Data updated successfully.",
            data: updatedData,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal Server Error.",
            data: null,
        });
    }
};