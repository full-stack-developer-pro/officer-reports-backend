const IncedentChecklist = require("../models/incidentChecklistModel");
const response = require("../services/response");

module.exports.incedentChecklistAdd = async (req, res) => {
    try {
        const { clientSiteId, incidentType, step1, step2, step3, step4, step5 } = req.body;

        const reportData = new IncedentChecklist({
            clientSiteId, 
            incidentType, 
            step1, 
            step2, 
            step3, 
            step4, 
            step5
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Incedent Checklist Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.incedentChecklistUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { clientSiteId, incidentType, step1, step2, step3, step4, step5 } = req.body;

        const updatedData = await IncedentChecklist.findByIdAndUpdate(
            id,
            {clientSiteId, incidentType, step1, step2, step3, step4, step5 },
            { new: true, runValidators: true }
        );

        if (!updatedData) {
            return res.status(404).json({
                success: false,
                message: "Data not found.",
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

module.exports.incedentChecklistGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await IncedentChecklist.findById(_id);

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

module.exports.getAllIncedentChecklist = async (req, res) => {
    try {
        const getData = await IncedentChecklist.find();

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

module.exports.incedentDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await IncedentChecklist.findByIdAndDelete(_id);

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

module.exports.incedentChecklistGetBySiteId = async (req, res) => {
    try {
        const { clientSiteId } = req.params;

        const getData = await IncedentChecklist.find({clientSiteId: clientSiteId});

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