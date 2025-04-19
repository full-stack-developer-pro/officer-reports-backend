const ParkingViolation = require("../models/parkingViolationModel");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const { transporter } = require("../services/emailService");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment");

module.exports.parkingViolationReportAdd = async (req, res) => {
    try {
        const { afterTypeChange, clientSiteId, detail, fine, licensePlateNumber, location, parkingViolationTypeId, typeIfOther, userId, vehicleColor, vehicleMake, vehicleModel, vehicleTowed, vin,
            violationNumber, violatorFirstName, violatorLastName
        } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate:  new Date().toLocaleString(),
        }));

        const site = await Site.findById(clientSiteId).select('siteName');
        if (!site) {
            return res.status(404).json({
                success: false,
                message: "Client site not found.",
                data: null,
            });
        }

        const user = await Officer.findById(userId).select("firstName lastName");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Officer not found.",
                data: null,
            });
        }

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

        const clientSite = await Site.findById(clientSiteId);
        if (!clientSite) {
            return res.status(404).json({
                success: false,
                message: "Client site not found.",
                data: null,
            });
        }

        const client = await Client.findById(clientSite.clientId).populate("adminId");

        const clientEmail = client.emailAddress;
        const adminEmail = client.adminId.emailAddress;

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: [clientEmail, adminEmail],
            subject: "New Parking Violation Report",
            html: `
                <h3>New Parking Violation Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
                <p>Violator Name: ${violatorFirstName} ${violatorLastName}</p>
                <p>Detail: ${detail}</p>
                <p>Location: ${location}</p>
                <p>LP Number: ${licensePlateNumber}</p>
            `
        };
        // try {
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }
        return res.status(201).json({ success: true, message: "Parking Violation Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.parkingViolationReportUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, description } = req.body;

        const attachments = req.files;
        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            description: description,
            uploadedDate:  new Date().toLocaleString(),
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

        const getData = await ParkingViolation.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "attachments.userId",
                select: "firstName lastName"
            })
            .populate({
                path: "parkingViolationTypeId",
                select: "typeName"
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
        const count = await ParkingViolation.countDocuments();
        const getData = await ParkingViolation.find()
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "parkingViolationTypeId",
                select: "typeName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            })

        if (!getData || getData.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Parking Violations Reports retrieved successfully.",
                data: getData,
                count: count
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

module.exports.removeAttachment = async (req, res) => {
    try {
        const { reportId, attachmentId } = req.params;

        const report = await ParkingViolation.findById(reportId);
        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Report not found',
            });
        }

        const attachmentIndex = report.attachments.findIndex(
            (attachment) => attachment._id.toString() === attachmentId
        );

        if (attachmentIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Attachment not found',
            });
        }

        report.attachments.splice(attachmentIndex, 1);

        await report.save();

        return res.status(200).json({
            success: true,
            message: 'Attachment removed successfully',
            data: report,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: 'Internal Server Error',
        });
    }
};

module.exports.parkingViolationSearch = async (req, res) => {
    try {
        const { parkingViolationTypeId, clientSiteId, licensePlateNumber, licensePlateComparison } = req.body;

        let query = {};

        if (parkingViolationTypeId) {
            query.parkingViolationTypeId = parkingViolationTypeId;
        }

        if (clientSiteId) {
            query.clientSiteId = clientSiteId;
        }

        if (licensePlateNumber && licensePlateComparison) {
            switch (licensePlateComparison) {
                case 'is_equal_to':
                    query.licensePlateNumber = licensePlateNumber;
                    break;
                case 'starts_with':
                    query.licensePlateNumber = new RegExp('^' + licensePlateNumber, 'i');
                    break;
                case 'contain':
                    query.licensePlateNumber = new RegExp(licensePlateNumber, 'i');
                    break;
                default:
                    return res.status(400).json({ message: 'Invalid LicensePlateComparison value' });
            }
        }

        const parkingViolations = await ParkingViolation.find(query);

        res.status(200).json(parkingViolations);
    } catch (error) {
        res.status(500).json({ message: 'Internal Server error', error });
    }
};

module.exports.filterParkingViolationReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, parkingViolationTypeId, licensePlateNumber, condition, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (parkingViolationTypeId) {
            matchStage.parkingViolationTypeId = new mongoose.Types.ObjectId(parkingViolationTypeId);
        }

        if (licensePlateNumber && condition) {
            switch (condition) {
                case 'is_equal_to':
                    matchStage.licensePlateNumber = licensePlateNumber;
                    break;
                case 'starts_with':
                    matchStage.licensePlateNumber = { $regex: `^${licensePlateNumber}`, $options: 'i' };
                    break;
                case 'contains':
                    matchStage.licensePlateNumber = { $regex: licensePlateNumber, $options: 'i' };
                    break;
                default:
                    break;
            }
        }

        if (fromDate && toDate) {
            matchStage.createdAt = {
                $gte: new Date(new Date(fromDate).setHours(23, 59, 59, 999)),
                $lte: new Date(new Date(toDate).setHours(23, 59, 59, 999)),
            };
        } else if (fromDate) {
            matchStage.createdAt = { $gte: new Date(fromDate) };
        } else if (toDate) {
            matchStage.createdAt = { $lte: new Date(toDate) };
        }

        pipeline.push({ $match: matchStage });

        pipeline.push({
            $lookup: {
                from: 'sites',
                localField: 'clientSiteId',
                foreignField: '_id',
                as: 'siteDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$siteDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'clients',
                localField: 'siteDetails.clientId',
                foreignField: '_id',
                as: 'clientDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$clientDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        if (clientId) {
            pipeline.push({
                $match: { 'siteDetails.clientId': new mongoose.Types.ObjectId(clientId) }
            });
        }

        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'userId',
                foreignField: '_id',
                as: 'officerDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$officerDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'types',
                localField: 'parkingViolationTypeId',
                foreignField: '_id',
                as: 'typeDetails'
            }
        });
        pipeline.push({
            $unwind: {
                path: '$typeDetails',
                preserveNullAndEmptyArrays: true
            }
        });
        pipeline.push({
            $project: {
                _id: 1,
                afterTypeChange: 1,
                attachments: 1,
                detail: 1,
                fine: 1,
                licensePlateNumber: 1,
                location: 1,
                typeIfOther: 1,
                vehicleColor: 1,
                vehicleMake: 1,
                vehicleModel: 1,
                vehicleTowed: 1,
                vin: 1,
                violationNumber: 1,
                violatorFirstName: 1,
                violatorLastName: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'typeDetails.typeName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const parkingViolationReports = await ParkingViolation.aggregate(pipeline);

        res.status(200).json(parkingViolationReports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const parkingViolationReports = await ParkingViolation.find()
        .populate('clientSiteId userId parkingViolationTypeId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const violationData = parkingViolationReports.map((violation) => ({
            ID: violation._id.toString(),
            Date_Entered: moment(violation.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: violation.userId && violation.userId.clientId && violation.userId.clientId.companyName
            ? violation.userId.clientId.companyName
            : 'N/A',
            Site: violation.clientSiteId ? violation.clientSiteId.siteName : 'N/A',
            Officer_Name: violation.userId
            ? `${violation.userId.firstName} ${violation.userId.lastName || ''}`.trim()
            : 'N/A',
            Type:  violation.parkingViolationTypeId ? violation.parkingViolationTypeId.typeName : 'N/A',
            Other_Type: violation.typeIfOther || 'N/A',
            LP_Number: violation.licensePlateNumber || 'N/A',
            Make: violation.vehicleMake || "N/A",
            Model: violation.vehicleModel || "N/A",
            Location: violation.location || "N/A",
            Details: violation.detail || "N/A",
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(violationData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Parking Violation Report");

        const filePath = path.join(__dirname, "../uploads", `Parking_Violation_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Parking_Violation_Report.xlsx", (err) => {
            if (err) {
                res.status(500).send("Error downloading the file.");
            } else {
                fs.unlinkSync(filePath);
            }
        });
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};