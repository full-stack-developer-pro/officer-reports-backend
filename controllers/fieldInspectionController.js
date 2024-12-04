const FieldInspection = require("../models/fieldInspectionModel");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const uaParser = require('ua-parser-js');
const userAgent = require('express-useragent');
const { transporter } = require("../services/emailService");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const moment = require("moment")

function userAgentParser(userAgent) {
    const parser = new uaParser(userAgent);
    const device = parser.getDevice();
    const browser = parser.getBrowser();
    const os = parser.getOS();

    return {
        device,
        browser,
        os
    };
}

const haversineDistance = (lat1, lon1, lat2, lon2) => {
    const toRadians = (degrees) => degrees * (Math.PI / 180);
    const R = 6371;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const distanceInKm = R * c;
    return distanceInKm * 0.621371;
};

module.exports.fieldInspectionAdd = async (req, res) => {
    try {
        const { entityId, inspectedOfficerOther, additionalComments, adminQuestions, adminQuestionDetail, alert, alertDetail, clientSiteId, createdHasLocationInfo, createdLatitude, userId,
            createdLongitude, DARCompleted, DARCompletedDetail, deviceInfo, deviceType, distracted, distractedDetail, inspectedOfficer, knowPostOrders, knowPostOrdersDetail, meetClient, meetClientDetail,
            openedAccuracyFeet, openedDateUtc, openedDistanceFromSiteFeet, openedHasLocationInfo, openedLatitude, openedLongitude, properUniform, properUniformDetail, properlyGroomed, properlyGroomedDetail, validLicenses,
            validLicensesDetail, vehicleDocsDetail, vehicleConditionDetail, vehicleDocsPresent, vehicleDocsPresentDetail, vehicleGoodCondition, vehicleServiceRequired, vehicleServiceRequiredDetail } = req.body;

        const officerAttachments = req.files.officerAttachments || [];
        const vehicleAttachments = req.files.vehicleAttachments || [];

        const officerAttachmentsPaths = officerAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const vehicleAttachmentsPaths = vehicleAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const site = await Site.findById(clientSiteId).select('geofenceCenter siteName');
        if (!site) {
            return res.status(404).json({ success: false, message: 'Client site not found' });
        }

        const { latitude: siteLatitude, longitude: siteLongitude } = site.geofenceCenter;

        const createdDistanceFromSiteFeet = haversineDistance(
            siteLatitude, siteLongitude, createdLatitude, createdLongitude
        );

        console.log(createdDistanceFromSiteFeet)


        const fieldInspectionData = new FieldInspection({
            entityId,
            additionalComments,
            adminQuestions,
            adminQuestionDetail,
            alert,
            alertDetail,
            clientSiteId,
            createdDistanceFromSiteFeet,
            createdHasLocationInfo,
            createdLatitude,
            createdLongitude,
            DARCompleted,
            DARCompletedDetail,
            deviceInfo,
            deviceType,
            distracted,
            distractedDetail,
            knowPostOrders,
            knowPostOrdersDetail,
            meetClient,
            meetClientDetail,
            officerAttachments: officerAttachmentsPaths,
            openedAccuracyFeet,
            openedDateUtc,
            openedDistanceFromSiteFeet,
            openedHasLocationInfo,
            openedLatitude,
            openedLongitude,
            properUniform,
            properUniformDetail,
            properlyGroomed,
            properlyGroomedDetail,
            validLicenses,
            validLicensesDetail,
            vehicleDocsDetail,
            vehicleConditionDetail,
            vehicleDocsPresent,
            vehicleDocsPresentDetail,
            vehicleGoodCondition,
            vehicleAttachments: vehicleAttachmentsPaths,
            vehicleServiceRequired,
            vehicleServiceRequiredDetail,
            userId,
            inspectedOfficer,
            inspectedOfficerOther
        });

        const savedData = await fieldInspectionData.save();

        const userData = await FieldInspection.findById(savedData._id).populate({
            path: "userId",
            select: "firstName lastName",
        });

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
            to: [clientEmail, adminEmail],  //clientEmail,
            subject: "New Field Inspection Report",
            html: `
                <h3>New Field Inspection Report Added By  ${userData.userId.firstName}</h3>
                <p>Officer Name: ${userData.userId.firstName} ${userData.userId.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
            `
        };
        try {
            await transporter.sendMail(mailOptions);
        } catch (emailError) {
        }

        return res.status(201).json({ success: true, message: "Field Inspection Add successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.fieldInspectionUpdate = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            entityId, userId, inspectedOfficerOther, additionalComments, adminQuestions, adminQuestionDetail, alert, alertDetail,
            createdHasLocationInfo, DARCompleted, DARCompletedDetail, deviceInfo, deviceType, distracted, distractedDetail,
            inspectedOfficer, knowPostOrders, knowPostOrdersDetail, meetClient, meetClientDetail,
            openedHasLocationInfo, properUniform, properUniformDetail, properlyGroomed, properlyGroomedDetail, validLicenses, isApproved,
            validLicensesDetail, vehicleDocsDetail, vehicleConditionDetail, vehicleDocsPresent, vehicleGoodCondition, vehicleServiceRequired,
            vehicleServiceRequiredDetail, approvedBy, approvedDate, description
        } = req.body;

        const officerAttachments = req.files.officerAttachments || [];
        const vehicleAttachments = req.files.vehicleAttachments || [];

        const officerAttachmentsPaths = officerAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            description: description,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const vehicleAttachmentsPaths = vehicleAttachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            description: description,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
        }));

        const existingInspection = await FieldInspection.findById(id);

        if (!existingInspection) {
            return res.status(404).json({ success: false, message: "Field Inspection not found" });
        }

        const updateData = {
            entityId,
            inspectedOfficerOther,
            additionalComments,
            adminQuestions,
            adminQuestionDetail,
            alert,
            alertDetail,
            createdHasLocationInfo,
            DARCompleted,
            DARCompletedDetail,
            deviceInfo,
            deviceType,
            distracted,
            distractedDetail,
            inspectedOfficer,
            knowPostOrders,
            knowPostOrdersDetail,
            meetClient,
            meetClientDetail,
            openedHasLocationInfo,
            properUniform,
            properUniformDetail,
            properlyGroomed,
            properlyGroomedDetail,
            validLicenses,
            validLicensesDetail,
            vehicleDocsDetail,
            vehicleConditionDetail,
            vehicleDocsPresent,
            vehicleGoodCondition,
            vehicleServiceRequired,
            vehicleServiceRequiredDetail,
            isApproved,
            approvedBy,
            approvedDate
        };

        if (officerAttachments.length > 0) {
            updateData.officerAttachments = [
                ...existingInspection.officerAttachments,
                ...officerAttachmentsPaths
            ];
        }

        if (vehicleAttachments.length > 0) {
            updateData.vehicleAttachments = [
                ...existingInspection.vehicleAttachments,
                ...vehicleAttachmentsPaths
            ];
        }

        const updatedData = await FieldInspection.findByIdAndUpdate(id, updateData, { new: true });

        if (!updatedData) {
            return res.status(404).json({ success: false, message: "Field Inspection not found" });
        }

        return res.status(200).json({ success: true, message: "Field Inspection updated successfully", data: updatedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal Server Error", data: null });
    }
};

module.exports.fieldInspectionGetById = async (req, res) => {
    try {
        const { _id } = req.params;
        const { openedLatitude, openedLongitude } = req.query;

        if (!openedLatitude || !openedLongitude) {
            return res.status(400).json({
                success: false,
                message: "Opened latitude and longitude must be provided in the query.",
                data: null
            });
        }

        const getData = await FieldInspection.findById(_id)
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "officerAttachments.userId",
                select: "firstName lastName"
            })
            .populate({
                path: "inspectedOfficer",
                select: "firstName lastName"
            })
            .populate({
                path: "approvedBy",
                select: "firstName lastName"
            })
            .populate({
                path: "clientSiteId",
                select: "siteName clientId geofenceCenter",
                populate: {
                    path: "clientId",
                    select: "companyName"
                }
            });

        if (!getData) {
            return res.status(404).json({
                success: false,
                message: "Data Not Found.",
                data: null
            });
        }

        const { geofenceCenter } = getData.clientSiteId;
        if (!geofenceCenter || !geofenceCenter.latitude || !geofenceCenter.longitude) {
            return res.status(400).json({
                success: false,
                message: "Geofence center information is missing for this client site.",
                data: null
            });
        }

        const openedLat = parseFloat(openedLatitude);
        const openedLon = parseFloat(openedLongitude);
        const openedDate = new Date();

        const openedDistanceFromSiteFeet = haversineDistance(
            geofenceCenter.latitude,
            geofenceCenter.longitude,
            openedLat,
            openedLon
        );

        const userAgentHeader = req.headers['user-agent'];

        const parsedUserAgent = userAgentParser(userAgentHeader);

        let deviceType = parsedUserAgent.device?.type || 'unknown';

        if (deviceType === 'unknown') {
            const fallbackParser = userAgent.parse(userAgentHeader);
            deviceType = fallbackParser.isMobile ? 'mobile' : fallbackParser.isTablet ? 'tablet' : 'desktop';
        }

        getData.openedLatitude = openedLat;
        getData.openedLongitude = openedLon;
        getData.openedDateUtc = openedDate;
        getData.openedDistanceFromSiteFeet = openedDistanceFromSiteFeet;
        getData.deviceType = deviceType;

        await getData.save();

        return res.status(200).json({
            success: true,
            message: "Field Inspection Data Retrieved Successfully.",
            data: getData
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

module.exports.getAllfieldInspections = async (req, res) => {
    try {
        const count = await FieldInspection.countDocuments();
        const getData = await FieldInspection.find()
            .populate({
                path: "userId",
                select: "firstName lastName"
            })
            .populate({
                path: "inspectedOfficer",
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
                count: 0
            });
        } else {
            return res.status(200).json({
                success: true,
                message: "Field Inspections retrieved successfully.",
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

module.exports.fieldInspectionDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await FieldInspection.findByIdAndDelete(_id);

        if (!Data || Data.length === 0) {
            response.success = false;
            response.message = "Data Not Found.";
            response.data = null;
            res.status(404).json(response);
        } else {
            response.success = true;
            response.message = "Field Inspection Deleted Successfully.";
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

        const inspection = await FieldInspection.findById(reportId);

        if (!inspection) {
            return res.status(404).json({ success: false, message: "Field Inspection not found" });
        }

        const updatedOfficerAttachments = inspection.officerAttachments.filter(
            attachment => attachment._id.toString() !== attachmentId
        );

        const updatedVehicleAttachments = inspection.vehicleAttachments.filter(
            attachment => attachment._id.toString() !== attachmentId
        );

        if (
            updatedOfficerAttachments.length === inspection.officerAttachments.length &&
            updatedVehicleAttachments.length === inspection.vehicleAttachments.length
        ) {
            return res.status(404).json({ success: false, message: "Attachment not found" });
        }

        inspection.officerAttachments = updatedOfficerAttachments;
        inspection.vehicleAttachments = updatedVehicleAttachments;

        await inspection.save();

        return res.status(200).json({
            success: true,
            message: "Attachment removed successfully",
            data: inspection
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

module.exports.filterFieldInspections = async (req, res) => {
    try {
        const { userId, clientSiteId, clientId, fromDate, toDate } = req.body;

        let pipeline = [];

        let matchStage = {};

        if (userId) {
            matchStage.userId = new mongoose.Types.ObjectId(userId);
        }

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        }

        if (fromDate && toDate) {
            matchStage.createdAt = {
                $gte: new Date(fromDate),
                $lte: new Date(toDate)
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

        if (clientId) {
            pipeline.push({
                $match: {
                    'siteDetails.clientId': new mongoose.Types.ObjectId(clientId)
                }
            });
        }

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

        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'userId',
                foreignField: '_id',
                as: 'userDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$userDetails',
                preserveNullAndEmptyArrays: true
            }
        });

        pipeline.push({
            $lookup: {
                from: 'officers',
                localField: 'inspectedOfficer',
                foreignField: '_id',
                as: 'inspectedOfficerDetails'
            }
        });

        pipeline.push({
            $unwind: {
                path: '$inspectedOfficerDetails',
                preserveNullAndEmptyArrays: true
            }
        });


        pipeline.push({
            $project: {
                _id: 1,
                entityId: 1,
                adminQuestions: 1,
                adminQuestionDetail: 1,
                alert: 1,
                alertDetail: 1,
                inspectedOfficerOther: 1,
                createdAccuracyFeet: 1,
                createdDistanceFromSiteFeet: 1,
                createdHasLocationInfo: 1,
                createdLatitude: 1,
                createdLongitude: 1,
                DARCompleted: 1,
                DARCompletedDetail: 1,
                deviceInfo: 1,
                deviceType: 1,
                distracted: 1,
                distractedDetail: 1,
                knowPostOrders: 1,
                knowPostOrdersDetail: 1,
                meetClient: 1,
                meetClientDetail: 1,
                officerAttachments: 1,
                openedAccuracyFeet: 1,
                openedDateUtc: 1,
                openedDistanceFromSiteFeet: 1,
                openedHasLocationInfo: 1,
                openedLatitude: 1,
                openedLongitude: 1,
                properUniform: 1,
                properUniformDetail: 1,
                properlyGroomed: 1,
                properlyGroomedDetail: 1,
                validLicenses: 1,
                validLicensesDetail: 1,
                vehicleDocsDetail: 1,
                vehicleConditionDetail: 1,
                vehicleDocsPresent: 1,
                vehicleDocsPresentDetail: 1,
                vehicleGoodCondition: 1,
                vehicleAttachments: 1,
                vehicleServiceRequired: 1,
                vehicleServiceRequiredDetail: 1,
                isApproved: 1,
                approvedBy: 1,
                approvedDate: 1,
                visibleToClientSite: 1,
                'userDetails.firstName': 1,
                'userDetails.lastName': 1,
                'siteDetails.siteName': 1,
                'siteDetails.clientId': 1,
                'clientDetails.companyName': 1,
                'inspectedOfficerDetails.firstName': 1,
                'inspectedOfficerDetails.lastName': 1,
                additionalComments: 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const fieldInspections = await FieldInspection.aggregate(pipeline);

        res.status(200).json(fieldInspections);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Internal Server error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const inspections = await FieldInspection.find()
            .populate('inspectedOfficer clientSiteId userId')
            .populate({
                path: 'userId',
                select: 'firstName lastName clientId',
                populate: { path: 'clientId', select: 'companyName' }
            });

        const inspectionData = inspections.map((inspection) => ({
            ID: inspection._id.toString(),
            Date_Entered: inspection.createdAt ? moment(inspection.createdAt).format("DD/MM/YYYY HH:mm:ss") : '',
            Client: inspection.userId && inspection.userId.clientId && inspection.userId.clientId.companyName
                ? inspection.userId.clientId.companyName
                : 'N/A',
            Site: inspection.clientSiteId?.siteName || 'N/A',
            Officer_Name: inspection.userId
                ? `${inspection.userId.firstName || ''} ${inspection.userId.lastName || ''}`.trim()
                : 'N/A',
            Inspected_Officer: inspection.inspectedOfficer
                ? `${inspection.inspectedOfficer.firstName || ''} ${inspection.inspectedOfficer.lastName || ''}`.trim()
                : 'N/A',
            Inspected_Officer_Other: inspection.inspectedOfficerOther || 'N/A',
            Alert: inspection.alert ? 'Yes' : 'No',
            Alert_Detail: inspection.alertDetail || 'N/A',
            Distracted: inspection.distracted ? 'Yes' : 'No',
            Distracted_Detail: inspection.distractedDetail || 'N/A',
            Proper_Uniform: inspection.properUniform ? 'Yes' : 'No',
            Proper_Uniform_Detail: inspection.properUniformDetail || 'N/A',
            Properly_Groomed: inspection.properlyGroomed ? 'Yes' : 'No',
            Properly_Groomed_Detail: inspection.properlyGroomedDetail || 'N/A',
            Valid_Licenses: inspection.validLicenses ? 'Yes' : 'No',
            Valid_Licenses_Detail: inspection.validLicensesDetail || 'N/A',
            DAR_Completed: inspection.DARCompleted ? 'Yes' : 'No',
            DAR_Completed_Detail: inspection.DARCompletedDetail || 'N/A',
            Know_Post_Orders: inspection.knowPostOrders ? 'Yes' : 'No',
            Know_Post_Orders_Detail: inspection.knowPostOrdersDetail || 'N/A',
            Admin_Question: inspection.adminQuestions ? 'Yes' : 'No',
            Admin_Question_Detail: inspection.adminQuestionDetail || 'N/A',
            Vehicle_Good_Condition: inspection.vehicleGoodCondition ? 'Yes' : 'No',
            Vehicle_Condition_Detail: inspection.vehicleConditionDetail || 'N/A',
            Vehicle_Service_Required: inspection.vehicleServiceRequired ? 'Yes' : 'No',
            Vehicle_Service_Required_Detail: inspection.vehicleServiceRequiredDetail || 'N/A',
            Vehicle_Docs_Present: inspection.vehicleDocsPresent ? 'Yes' : 'No',
            Vehicle_Docs_Present_Detail: inspection.vehicleDocsPresentDetail || 'N/A',
            Met_With_Client: inspection.meetClient ? 'Yes' : 'No',
            Client_Meeting_Info: inspection.meetClientDetail || 'N/A',
            Comments: inspection.additionalComments || 'N/A',
        }));
        console.log(inspectionData)

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(inspectionData);

        // const headerCellStyle = {
        //     font: { bold: true, color: { rgb: "FFFFFF" } },
        //     fill: {
        //         fgColor: { rgb: "4F81BD" }
        //     }
        // };
        // console.log(headerCellStyle)

        // const headers = Object.keys(inspectionData[0]);
        // headers.forEach((header, index) => {
        //     const cellAddress = XLSX.utils.encode_cell({ c: index, r: 0 });
        //     worksheet[cellAddress] = { v: header, t: 's', s: headerCellStyle };
        // });
        // console.log(headers)

        // worksheet['!cols'] = headers.map(() => ({ wch: 20 }));

        const range = XLSX.utils.decode_range(worksheet['!ref']);
        for (let col = range.s.c; col <= range.e.c; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
            if (!worksheet[cellAddress]) continue;
            
            worksheet[cellAddress].s = {
                font: { bold: true, color: { rgb: "FFFFFF" } },
                fill: { patternType: "solid", fgColor: { rgb: "4F81BD" } },
                alignment: { horizontal: "center", vertical: "center" }
            };
        }

        XLSX.utils.book_append_sheet(workbook, worksheet, "Field Inspections");

        const filePath = path.join(__dirname, "../uploads", `Field_Inspection_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Field_Inspection_Report.xlsx", (err) => {
            if (err) {
                console.error("File download error:", err);
                res.status(500).send("Error downloading the file.");
            } else {
                fs.unlinkSync(filePath);
            }
        });
    } catch (error) {
        console.error("Error generating Excel report:", error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error.",
        });
    }
};


// module.exports.downloadFile = async (req, res) => {
//     try {
//         const inspections = await FieldInspection.find()
//         .populate('inspectedOfficer clientSiteId userId')
//         .populate({
//             path: 'userId',
//             select: 'firstName lastName clientId',
//             populate: { path: 'clientId', select: 'companyName' }
//         });

//         const inspectionData = inspections.map((inspection) => ({
//             ID: inspection._id,
//             Date_Entered: moment(inspection.createdAt).format("DD/MM/YYYY HH:mm:ss") || '',
//             Client: inspection.userId && inspection.userId.clientId ? inspection.userId.clientId.companyName : 'N/A',
//             Site: inspection.clientSiteId ? inspection.clientSiteId.siteName : 'N/A',
//             Officer_Name: inspection.userId
//             ? `${inspection.userId.firstName} ${inspection.userId.lastName || ''}`.trim()
//             : 'N/A',
//             Inspected_Officer: inspection.inspectedOfficer
//             ? `${inspection.inspectedOfficer.firstName} ${inspection.inspectedOfficer.lastName || ''}`.trim()
//             : 'N/A',
//             //Inspected_Officer: inspection.inspectedOfficer ? inspection.inspectedOfficer.firstName : 'N/A',
//             Inspected_Officer_Other: inspection.inspectedOfficerOther || 'N/A',
//             Alert: inspection.alert ? 'Yes' : 'No' || 'N/A',
//             Alert_Detail: inspection.alertDetail || 'N/A',
//             Distracted: inspection.distracted || 'N/A',
//             Distracted_Detail: inspection.distractedDetail || "N/A",
//             Proper_Uniform: inspection.properUniform || 'N/A',
//             Proper_Uniform_Detail: inspection.properUniformDetail || 'N/A',
//             Properly_Groomed: inspection.properlyGroomed || 'N/A',
//             Properly_Groomed_Detail: inspection.properlyGroomedDetail || 'N/A',
//             Valid_Licenses: inspection.validLicenses || 'N/A',
//             Valid_Licenses_Detail: inspection.validLicensesDetail || 'N/A',
//             DAR_Completed: inspection.DARCompleted ? 'Yes' : 'No',
//             DAR_Completed_Detail: inspection.DARCompletedDetail || 'N/A',
//             Nnow_Post_Orders: inspection.knowPostOrders || 'N/A',
//             Know_Post_Orders_Detail: inspection.knowPostOrdersDetail || 'N/A',
//             Admin_Question: inspection.adminQuestions || 'N/A',
//             Admin_Question_Detail: inspection.adminQuestionDetail || 'N/A',
//             Vehicle_Good_Condition: inspection.vehicleGoodCondition || 'N/A',
//             Vehicle_Condition_Detail: inspection.vehicleConditionDetail || 'N/A',
//             Vehicle_Service_Required: inspection.vehicleServiceRequired || 'N/A',
//             Vehicle_Service_Required_Detail: inspection.vehicleServiceRequiredDetail || 'N/A',
//             Vehicle_Docs_Present: inspection.vehicleDocsPresent || 'N/A',
//             Vehicle_Docs_Present_Detail: inspection.vehicleDocsPresentDetail || 'N/A',
//             Met_With_Client: inspection.meetClient || 'N/A',
//             Client_Meeting_Info: inspection.meetClientDetail || 'N/A',
//             Comments: inspection.additionalComments || 'N/A',
//         }));

//         const workbook = XLSX.utils.book_new();
//         const worksheet = XLSX.utils.json_to_sheet(inspectionData);
//         XLSX.utils.book_append_sheet(workbook, worksheet, "Field Inspections");

//         const filePath = path.join(__dirname, "../uploads", `Field_Inspection_Report_${Date.now()}.xlsx`);

//         XLSX.writeFile(workbook, filePath);

//         res.download(filePath, "Field_Inspection_Report.xlsx", (err) => {
//             if (err) {
//                 console.error("File download error:", err);
//             }
//             fs.unlinkSync(filePath);
//         });
//     } catch (error) {
//         console.error("Error generating Excel report:", error);
//         res.status(500).json({
//             success: false,
//             message: "Internal Server Error.",
//         });
//     }
// };