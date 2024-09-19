const ParkingViolation = require("../models/parkingViolationModel");
const response = require("../services/response");

module.exports.parkingViolationReportAdd = async (req, res) => {
    try {
        const { afterTypeChange, clientSiteId, detail, fine, licensePlateNumber, location, parkingViolationTypeId, typeIfOther, userId, vehicleColor, vehicleMake, vehicleModel, vehicleTowed, vin, 
            violationNumber, violatorFirstName, violatorLastName
              } = req.body;

        const attachments  = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const reportData = new ParkingViolation({
            afterTypeChange, 
            clientSiteId, 
            detail, 
            fine, 
            licensePlateNumber, 
            location, 
            parkingViolationTypeId, 
            typeIfOther, 
            userId, 
            vehicleColor, 
            vehicleMake, 
            vehicleModel, 
            vehicleTowed, 
            vin, 
            violationNumber, 
            violatorFirstName, 
            violatorLastName,
            attachments: attachmentsPaths
        });

        const savedData = await reportData.save();

        return res.status(201).json({ success: true, message: "Parking Violation Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.parkingViolationReportUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { afterTypeChange, clientSiteId, detail, fine, licensePlateNumber, location, parkingViolationTypeId, typeIfOther, vehicleColor, vehicleMake, vehicleModel, vehicleTowed, vin, 
            violationNumber, violatorFirstName, violatorLastName
              } = req.body;

        const attachments = req.files;
        const attachmentsPaths = attachments.map((image) => ({
            path: image.path,
            url: `/uploads/${image.filename}`,
        }));

        const existingReport = await ParkingViolation.findById(id);

        if (!existingReport) {
            return res.status(404).json({ success: false, message: "Data not found" });
        }

        let updatedAttachments = existingReport.attachments || [];
        if (attachments.length > 0) {
            updatedAttachments = [...updatedAttachments, ...attachmentsPaths];
        }

        const updateData = {
            afterTypeChange, 
            clientSiteId, 
            detail, 
            fine, 
            licensePlateNumber, 
            location, 
            parkingViolationTypeId, 
            typeIfOther,  
            vehicleColor, 
            vehicleMake, 
            vehicleModel, 
            vehicleTowed, 
            vin, 
            violationNumber, 
            violatorFirstName, 
            violatorLastName,
            attachments: updatedAttachments
        };

        const updatedData = await ParkingViolation.findByIdAndUpdate(id, updateData, { new: true });

        return res.status(200).json({ success: true, message: "Parking Violation Report updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};



module.exports.parkingViolationReportGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await ParkingViolation.findById(_id);

        if (!getData || getData.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Parking Violation Report Data Get Successfully.";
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

module.exports.getAllParkingViolationReport = async (req, res) => {
    try {
        const getData = await ParkingViolation.find();

        if (!getData || getData.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null,
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Parking Violations Reports retrieved successfully.",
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

module.exports.parkingViolationReportDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await ParkingViolation.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Report Deleted Successfully.";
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


module.exports.parkingViolationSearch = async (req, res) => {
    try {
        const { parkingViolationTypeId, clientSiteId, licensePlateNumber, LicensePlateComparison } = req.body;

        let query = {};

        if (parkingViolationTypeId) {
            query.parkingViolationTypeId = parkingViolationTypeId;
        }

        if (clientSiteId) {
            query.clientSiteId = clientSiteId;
        }

        if (licensePlateNumber && LicensePlateComparison) {
            switch (LicensePlateComparison) {
                case 'is_equal_to':
                    query.licensePlateNumber = licensePlateNumber;
                    break;
                case 'starts_with':
                    query.licensePlateNumber = new RegExp('^' + licensePlateNumber, 'i'); // Case insensitive
                    break;
                case 'contain':
                    query.licensePlateNumber = new RegExp(licensePlateNumber, 'i'); // Case insensitive match
                    break;
                default:
                    return res.status(400).json({ message: 'Invalid LicensePlateComparison value' });
            }
        }

        const parkingViolations = await ParkingViolation.find(query);

        res.status(200).json(parkingViolations);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
