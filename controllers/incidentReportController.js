const IncidentReport = require("../models/incidentReportModel");
const response = require("../services/response");

module.exports.incidentReportAdd = async (req, res) => {
    try {
        const { clientSiteId, afterTypeChange, fireTruckNumber, fromMain, incidentDate, incidentDetails, incidentLocation, incidentOtherType, incidentReportNumber,
            incidentSummary, incidentTypeId, officerActions, policeCalled, policeInfo, suspectContactInfo, suspectNames, userId, victimContactInfo, victimName, whyPoliceNotCalled, witnessContactInfo,
            witnessNames} = req.body;

        const attachments = req.files;
    
        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const incedentReportData = new IncidentReport({
            clientSiteId, 
            afterTypeChange, 
            attachments: attachmentsPaths, 
            fireTruckNumber, 
            fromMain, 
            incidentDate, 
            incidentDetails, 
            incidentLocation, 
            incidentOtherType, 
            incidentReportNumber,
            incidentSummary, 
            incidentTypeId, 
            officerActions, 
            policeCalled, 
            policeInfo, 
            suspectContactInfo, 
            suspectNames, 
            userId, 
            victimContactInfo, 
            victimName, 
            whyPoliceNotCalled, 
            witnessContactInfo,
            witnessNames
        });

        const savedData = await incedentReportData.save();

        return res.status(201).json({ success: true, message: "Incedent Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.incedentReportUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { clientSiteId, afterTypeChange, fireTruckNumber, fromMain, incidentDate, incidentDetails, incidentLocation, incidentOtherType, incidentReportNumber,
            incidentSummary, incidentTypeId, officerActions, policeCalled, policeInfo, suspectContactInfo, suspectNames, victimContactInfo, victimName, whyPoliceNotCalled, witnessContactInfo,
            witnessNames} = req.body;

        const attachments = req.files;
    
        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const updateData = {
            clientSiteId, 
            afterTypeChange,  
            fireTruckNumber, 
            fromMain, 
            incidentDate, 
            incidentDetails, 
            incidentLocation, 
            incidentOtherType, 
            incidentReportNumber,
            incidentSummary, 
            incidentTypeId, 
            officerActions, 
            policeCalled, 
            policeInfo, 
            suspectContactInfo, 
            suspectNames, 
            victimContactInfo, 
            victimName, 
            whyPoliceNotCalled, 
            witnessContactInfo,
            witnessNames
        };

        if (attachments.length > 0) {
            updateData.attachments = attachmentsPaths;
        }

        const updatedData = await IncidentReport.findByIdAndUpdate(id, updateData, { new: true });

        if (!updatedData) {
            return res.status(404).json({ success: false, message: "data not found" });
        }

        return res.status(200).json({ success: true, message: "Incedent Report updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};


module.exports.incedentReportGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const count = await IncidentReport.countDocuments();

        const getData = await IncidentReport.findById(_id)
        .populate({
            path: "userId",
            select: "firstName lastName"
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
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Incedent Report Data Get Successfully.";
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

module.exports.getAllIncedentReport = async (req, res) => {
    try {
        const getData = await IncidentReport.find()
        .populate({
            path: "userId",
            select: "firstName lastName"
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
                message: "Incedent Reports retrieved successfully.",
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

module.exports.incedentReportDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await IncidentReport.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Incedent Report Deleted Successfully.";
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

