const TruckCheckIn = require("../models/truckCheckInModel");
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

module.exports.truckCheckInCreate = async (req, res) => {
    try {
        const { clientId, clientSiteId, company, inDate, inDriver, userId, LPNumber, tractorNumber,
            VIN, inSealNumber, inTrailerNumber, dockBayNumber } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((image) => ({
            _id: new mongoose.Types.ObjectId(),
            path: image.path,
            url: `/uploads/${image.filename}`,
            userId: userId,
            uploadedDate: new Date().toLocaleString(),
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
            subject: "New Truck Check In Report.",
            html: `
                <h3>New Truck Check In Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
                <p>LP Number: ${LPNumber}</p>
                <p>Company: ${company}</p>
                <p>Driver: ${inDriver}</p>
                <p>Tractor Number: ${tractorNumber}</p>
            `
        };
        // try {
        //      transporter.sendMail(mailOptions);
        // } catch (emailError) {
        // }

        return res.status(201).json({ success: true, message: "truck check in detail added successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.updateTruckCheckInAttachments = async (req, res) => {
    try {
        const { userId, description } = req.body;
        const { _id } = req.params;
        const attachments = req.files;

        let newAttachments = [];
        if (attachments && attachments.length > 0) {
            newAttachments = attachments.map((image) => ({
                _id: new mongoose.Types.ObjectId(),
                path: image.path,
                url: `/uploads/${image.filename}`,
                userId: userId,
                description: description,
                uploadedDate: new Date().toLocaleString(),
            }));
        } else {
            return res.status(400).json({ success: false, message: 'No attachments uploaded' });
        }

        const updatedTruckCheckIn = await TruckCheckIn.findByIdAndUpdate(
            _id,
            {
                $push: { attachments: { $each: newAttachments } }, 
            },
            { new: true } 
        );

        if (!updatedTruckCheckIn) {
            return res.status(404).json({ success: false, message: 'Truck Check-In not found', data: null });
        }

        return res.status(200).json({ success: true, message: 'Truck Check-In attachments updated successfully', data: updatedTruckCheckIn });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.truckCheckInGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await TruckCheckIn.findById(_id)
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "attachments.userId",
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
        const getData = await TruckCheckIn.find()
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "attachments.userId",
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
        const getData = await TruckCheckIn.find({ userId: userId })
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "attachments.userId",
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

module.exports.removeAttachment = async (req, res) => {
    try {
        const { reportId, attachmentId } = req.params;

        const report = await TruckCheckIn.findById(reportId);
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

module.exports.filterTruckLogReports = async (req, res) => {
    try {
        const { clientId, clientSiteId, company, companyCondition, inDriver, driverCondition, outTrailerNumber, trailerCondition, fromDate, toDate } = req.body;

        let pipeline = [];
        let matchStage = {};

        if (clientSiteId) {
            matchStage.clientSiteId = new mongoose.Types.ObjectId(clientSiteId);
        } 

        if (company && companyCondition) {
            switch (companyCondition) {
                case 'is_equal_to':
                    matchStage.company = company;
                    break;
                case 'starts_with':
                    matchStage.company = { $regex: `^${company}`, $options: 'i' };
                    break;
                case 'contains':
                    matchStage.company = { $regex: company, $options: 'i' };
                    break;
                default:
                    break;
            }
        }

        if (inDriver && driverCondition) {
            switch (driverCondition) {
                case 'is_equal_to':
                    matchStage.inDriver = inDriver;
                    break;
                case 'starts_with':
                    matchStage.inDriver = { $regex: `^${inDriver}`, $options: 'i' };
                    break;
                case 'contains':
                    matchStage.inDriver = { $regex: inDriver, $options: 'i' };
                    break;
                default:
                    break;
            }
        }

        if (outTrailerNumber && trailerCondition) {
            switch (trailerCondition) {
                case 'is_equal_to':
                    matchStage.outTrailerNumber = outTrailerNumber;
                    break;
                case 'starts_with':
                    matchStage.outTrailerNumber = { $regex: `^${outTrailerNumber}`, $options: 'i' };
                    break;
                case 'contains':
                    matchStage.outTrailerNumber = { $regex: outTrailerNumber, $options: 'i' };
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
            $project: {
                _id: 1,
                LPNumber: 1,
                attachments: 1,
                customerName: 1,
                dockBayNumber: 1,
                inDriver: 1,
                company: 1,
                inNotes: 1,
                inSealNumber: 1,
                inTrailerNumber: 1,
                isOut: 1,
                LPNumber: 1,
                outDriver: 1,
                outNotes: 1,
                outOfficerFullName: 1,
                outSealNumber: 1,
                outTrailerNumber: 1,
                inDate: 1,
                outDate: 1,
                tractorNumber: 1,
                VIN: 1,
                'siteDetails.siteName': 1,
                'clientDetails.companyName': 1,
                'officerDetails.firstName': 1,
                'officerDetails.lastName': 1,
                createdAt: 1,
                updatedAt: 1
            }
        });

        const truckCheckInReports = await TruckCheckIn.aggregate(pipeline);

        res.status(200).json(truckCheckInReports);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
};

module.exports.downloadFile = async (req, res) => {
    try {
        const truckCheckInReports = await TruckCheckIn.find()
        .populate('clientSiteId userId') 
        .populate({
            path: 'userId',
            select: 'firstName lastName clientId', 
            populate: { path: 'clientId', select: 'companyName' }
        });

        const truckLogData = truckCheckInReports.map((truck) => ({
            In_Date: moment(truck.inDate).format("DD/MM/YYYY HH:mm") || 'N/A',
            Out_Date:  moment(truck.outDate).format("DD/MM/YYYY HH:mm") || 'N/A',
            Client: truck.userId && truck.userId.clientId && truck.userId.clientId.companyName
            ? truck.userId.clientId.companyName
            : 'N/A',
            Company: truck.company || 'N/A',
            Site: truck.clientSiteId ? truck.clientSiteId.siteName : 'N/A',
            Signed_In_By: truck.userId
            ? `${truck.userId.firstName} ${truck.userId.lastName || ''}`.trim()
            : 'N/A',
            Signed_Out_By: truck.outUserId
            ? `${truck.outUserId.firstName} ${truck.outUserId.lastName || ''}`.trim()
            : 'N/A',
            In_Driver: truck.inDriver || 'N/A',
            Tractor_Number: truck.tractorNumber || 'N/A',
            In_Trailer_Number: truck.inTrailerNumber || 'N/A',
            In_Seal_Number: truck.inSealNumber || 'N/A',
            In_Notes: truck.inNotes || 'N/A',
            Out_Driver: truck.outDriver || 'N/A',
            Out_Trailer_Number: truck.outTrailerNumber || 'N/A',
            Out_Seal_Number: truck.outSealNumber || 'N/A',
            Out_Notes: truck.outNotes || 'N/A',
        }));

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(truckLogData);

        XLSX.utils.book_append_sheet(workbook, worksheet, "Truck Log Report");

        const filePath = path.join(__dirname, "../uploads", `Truck_Log_Report_${Date.now()}.xlsx`);

        XLSX.writeFile(workbook, filePath, { bookType: 'xlsx', type: 'buffer' });

        res.download(filePath, "Truck_Log_Report.xlsx", (err) => {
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
