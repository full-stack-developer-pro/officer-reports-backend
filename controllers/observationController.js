const Observation = require("../models/addObservationModel");
const response = require("../services/response");

module.exports.addObservation = async (req, res) => {
    try {
        const { observationTypeId, comments, afterTypeChange  } = req.body;

        const addData = new Observation({
            observationTypeId,
            comments,
            afterTypeChange,
        });

        const savedData = await addData.save();

        return res.status(201).json({
            success: true,
            message: "Observation added successfully.",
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

module.exports.updateObservation = async (req, res) => {
    try {
        const { id } = req.params;
        const { observationTypeId, comments } = req.body;

        const updatedData = await Observation.findByIdAndUpdate(
            id,
            { observationTypeId, comments },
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
            message: "Observation updated successfully.",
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

module.exports.observationGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Observation.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Observation Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Observation Get Successfully.";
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

module.exports.getAllObservations = async (req, res) => {
    try {
        const getData = await Observation.find()
                      .populate({
                        path: "observationTypeId",
                        select: "typeName"
                      });

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Observations retrieved successfully.",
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

module.exports.observationDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await Observation.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Observation Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Observation Deleted Successfully.";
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

