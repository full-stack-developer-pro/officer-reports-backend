const IncidentReport = require("../models/incidentReportModel");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const { transporter } = require("../services/emailService");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment")

module.exports.incidentReportAdd = async (req, res) => {
    try {
        const { clientSiteId, clientId, afterTypeChange, fireTruckNumber, fromMain, incidentDate, incidentDetails, incidentLocation, incidentOtherType, incidentReportNumber,
            incidentSummary, incidentTypeId, officerActions, policeCalled, policeInfo, suspectContactInfo, suspectNames, userId, victimContactInfo, victimName, whyPoliceNotCalled, witnessContactInfo,
            witnessNames, ambulanceNumber} = req.body;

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

        const incedentReportData = new IncidentReport({
            clientSiteId, 
            clientId,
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
            witnessNames,
            ambulanceNumber
        });

        const savedData = await incedentReportData.save();
        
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
            subject: "New Incident Report",
            html: `
                <h3>New Incident Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
            `
        };

        // try { 
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }

        return res.status(201).json({ success: true, message: "Incedent Report Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.incedentReportUpdate = async (req, res) => {
    try {
        const { id } = req.params; 
        const { userId, description } = req.body; 
        const attachments = req.files; 

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(), 
            path: image.path,
            url: `/uploads/${image.filename}`,
            description: description, 
            userId: userId, 
            uploadedDate: new Date().toLocaleString()
        }));

        const existingReport = await IncidentReport.findById(id);

        if (!existingReport) {
            return res.status(404).json({ 
                success: false, 
                message: "Incident Report not found" 
            });
        }

        if (attachments.length > 0) {
            existingReport.attachments = [
                ...existingReport.attachments, 
                ...attachmentsPaths 
            ];
        }
        const updatedData = await existingReport.save();

        return res.status(200).json({
            success: true,
            message: "Incident Report updated successfully",
            data: updatedData
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            data: null
        });
    }
};

module.exports.incedentReportGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await IncidentReport.findById(_id)
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "attachments.userId",
            select: "firstName lastName"
        })
        .populate({
            path: "incidentTypeId",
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
        const count = await IncidentReport.countDocuments();
        const getData = await IncidentReport.find()
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "incidentTypeId",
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
            return res.status(200).json({
                success: true,
                message: "Data Not Found.",
                data: null,
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Incedent Reports retrieved successfully.",
                data: getData,
                count: count
            });
        }
    } catch (error) {
        console.log(error)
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


module.exports.removeAttachment = async (req, res) => {
    try {
        const { reportId, attachmentId } = req.params;

        const report = await IncidentReport.findById(reportId);
        if (!report) {
            return res.status(404).json({
                success: false,
                message: 'Incident Report not found',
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

module.exports.filterIncidentReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, userId, incidentTypeId, incidentDetails, incidentReportNumber, condition, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (userId) {
            matchStage.userId = new mongoose.Types.ObjectId(userId);
        }

        if (incidentTypeId) {
            matchStage.incidentTypeId = new mongoose.Types.ObjectId(incidentTypeId);
        }

        if (incidentDetails) {
            matchStage.incidentDetails = { $regex: incidentDetails, $options: 'i' };
        }

        if (incidentReportNumber && condition) {
            switch (condition) {
                case 'is_equal_to':
                    matchStage.incidentReportNumber = incidentReportNumber;
                    break;
                case 'starts_with':
                    matchStage.incidentReportNumber = { $regex: `^${incidentReportNumber}`, $options: 'i' };
                    break;
                case 'contains':
                    matchStage.incidentReportNumber = { $regex: incidentReportNumber, $options: 'i' };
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
                localField: 'incidentTypeId',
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
                fireTruckNumber: 1,
                incidentDetails: 1,
                incidentReportNumber: 1,
                incidentDate: 1,
                incidentOtherType: 1,
                incidentLocation: 1,
                incidentSummary: 1,
                officerActions: 1,
                policeCalled: 1,
                policeInfo: 1,
                suspectNames: 1,
                suspectContactInfo: 1,
                witnessNames: 1,
                victimContactInfo: 1,
                victimName: 1,
                attachments: 1,
                whyPoliceNotCalled: 1,
                witnessContactInfo: 1,
                isApproved: 1,
                witnessNames: 1,
                ambulanceNumber: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                'typeDetails.typeName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const incidentReports = await IncidentReport.aggregate(pipeline);

        res.status(200).json(incidentReports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};


module.exports.downloadFile = async (req, res) => {
    try {
        const incedentReports = await IncidentReport.find()
        .populate('clientSiteId userId incidentTypeId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const incidentData = incedentReports.map((incident) => ({
            ID: incident._id.toString(),
            Date_Entered: moment(incident.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
            Client: incident.userId && incident.userId.clientId && incident.userId.clientId.companyName
            ? incident.userId.clientId.companyName
            : 'N/A',
            Site: incident.clientSiteId ? incident.clientSiteId.siteName : 'N/A',
            Officer_Name: incident.userId
            ? `${incident.userId.firstName} ${incident.userId.lastName || ''}`.trim()
            : 'N/A',
            Entered_By: incident.userId ? incident.userId.firstName : 'N/A',
            Incident_Date: incident.incidentDate || 'N/A',
            Incident_Type: incident.incidentTypeId ? incident.incidentTypeId.typeName : 'N/A',
            Other_Type: incident.incidentOtherType || 'N/A',
            Victim_Name: incident.victimName || 'N/A',
            Victim_Contact_Info: incident.victimContactInfo || 'N/A',
            Suspect_Name: incident.suspectNames || "N/A",
            Suspect_Contact_Info: incident.suspectContactInfo || "N/A",
            Witness_Name: incident.witnessNames || "N/A",
            Witness_Contact_Info: incident.witnessContactInfo || "N/A",
            Incident_Location: incident.incidentLocation || "N/A",
            Incident_Summary: incident.incidentSummary || "N/A",
            Police_Called: incident.policeCalled ? 'Yes' : 'No',
            If_Not_Why: incident.whyPoliceNotCalled || "N/A",
            Police_Info: incident.policeInfo || "N/A",
            Fire_Truck_Number: incident.fireTruckNumber || "N/A",
            Ambulance_Number: incident.ambulanceNumber || "N/A",
            Officer_Actions: incident.officerActions || "N/A",
            Who_What_When_etc: incident.incidentDetails || "N/A",
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(incidentData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Incedent Report");

        const filePath = path.join(__dirname, "../uploads", `Incedent_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Incedent_Report.xlsx", (err) => {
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

module.exports.filterIncidentAnalysis = async (req, res) => {
    try {
        const { clientId, clientSiteId, incidentTypeId, fromMonth, toMonth, fromYear, toYear } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }
        if (incidentTypeId && Array.isArray(incidentTypeId)) {
            matchStage.incidentTypeId = { $in: incidentTypeId.map(id => new mongoose.Types.ObjectId(id)) };
        }

        if (fromMonth || toMonth || fromYear || toYear) {
            const fromDate = fromMonth 
                ? new Date(fromMonth.split('/')[1], Number(fromMonth.split('/')[0]) - 1, 1) 
                : fromYear 
                    ? new Date(fromYear, 0, 1) 
                    : null;

            const toDate = toMonth 
                ? new Date(toMonth.split('/')[1], Number(toMonth.split('/')[0]), 0, 23, 59, 59, 999) 
                : toYear 
                    ? new Date(toYear, 11, 31, 23, 59, 59, 999) 
                    : null;

            if (fromDate && toDate) {
                matchStage.createdAt = { $gte: fromDate, $lte: toDate };
            } else if (fromDate) {
                matchStage.createdAt = { $gte: fromDate };
            } else if (toDate) {
                matchStage.createdAt = { $lte: toDate };
            }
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
                from: 'types',
                localField: 'incidentTypeId',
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
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'typeDetails.typeName': 1,
                'typeDetails.color': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const incidentReports = await IncidentReport.aggregate(pipeline);

        const reportCount = incidentReports.length;

        res.status(200).json({incidentReports, reportCount});
    } catch (error) {
        res.status(500).json({ message: 'Internal Server Error' });
    }
};
