const Visitor = require("../models/visitorModel");
const response = require("../services/response");
const mongoose = require('mongoose');
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const { transporter } = require("../services/emailService");

module.exports.visitorLogCreate = async (req, res) => {
    try {
        const { LPNumber, badgeNumber, temperature, company, visitorName, userId, clientSiteId, visitorIdTypeId, destination, faceCovering,
            inNotes, typeIfOther, description } = req.body;

        const attachments = req.files;

        const attachmentsPaths = attachments.map((file) => ({
            _id: new mongoose.Types.ObjectId(), 
            path: file.path,  
            url: `/uploads/${file.filename}`,  
            description: description,
            userId: userId,
            uploadedDate:  new Date().toLocaleString(),
        }));

        const site = await Site.findById(clientSiteId).select('siteName');
        const user = await Officer.findById(userId).select("firstName lastName");

        const reportData = new Visitor({
            LPNumber, 
            badgeNumber, 
            visitorName, 
            userId, 
            clientSiteId, 
            visitorIdTypeId, 
            temperature,
            destination, 
            faceCovering,
            inNotes, 
            typeIfOther,
            company,
            attachments: attachmentsPaths,
            inDate: new Date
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
            subject: "New Visitor Check In Report.",
            html: `
                <h3>New Visitor Check In Report Added By ${user.firstName}</h3>
                <p>Officer Name: ${user.firstName} ${user.lastName}</p>
                <p>Site Name: ${site.siteName}</p>
                <p>Visitor Name: ${visitorName}</p>
                <p>Destination: ${destination}</p>
                <p>Company: ${company}</p>
                <p>Entry Notes: ${inNotes}</p>
            `
        };
        try {
            await transporter.sendMail(mailOptions);
        } catch (emailError) {
        }

        return res.status(201).json({ success: true, message: "visitor log added successfully", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.visitorCheckOut = async (req, res) => {
    try {
        const { id } = req.params;  
        const { outNotes } = req.body;

        const originalCheckIn = await Visitor.findById(id);
        if (!originalCheckIn) {
            return res.status(404).json({ success: false, message: "data not found", data: null });
        }

        const newCheckIn = new Visitor({
            LPNumber: originalCheckIn.LPNumber,
            afterTypeChange: originalCheckIn.afterTypeChange,
            badgeNumber: originalCheckIn.badgeNumber,
            visitorName: originalCheckIn.visitorName,
            clientSiteId: originalCheckIn.clientSiteId,
            userId: originalCheckIn.userId,
            visitorIdTypeId: originalCheckIn.visitorIdTypeId,
            temperature: originalCheckIn.temperature,
            destination: originalCheckIn.destination,
            inNotes: originalCheckIn.inNotes,
            typeIfOther: originalCheckIn.typeIfOther,
            company: originalCheckIn.company,
            
            outNotes,
            isCheckOut: true,
            outDate: new Date
        });


        const savedData = await newCheckIn.save();

        return res.status(201).json({ success: true, message: "Visitor checked Out.", data: savedData });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};


module.exports.visitorLogGetById = async (req, res) => {
    try {
        const { _id } = req.params;

        const getData = await Visitor.findById(_id)
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "attachments.userId",
            select: "firstName lastName"
        })
        .populate({
            path: "visitorIdTypeId",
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

module.exports.getAllVisitorLogs = async (req, res) => {
    try {
        const getData = await Visitor.find()
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "visitorIdTypeId",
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

module.exports.getAllVisitorLogsByUserId = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isCheckOut } = req.query;

        let filter = { userId: userId };

        if (isCheckOut !== undefined) {
            filter.isCheckOut = isCheckOut;
        }

        const getData = await Visitor.find(filter)
        .populate({
            path: "userId",
            select: "firstName lastName"
        })
        .populate({
            path: "visitorIdTypeId",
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

module.exports.updateAttachments = async (req, res) => {
    try {
        const { id } = req.params;  
        const attachments = req.files;
        const { description, userId } = req.body;

        if (!attachments || attachments.length === 0) {
            return res.status(400).json({ success: false, message: "No attachments provided", data: null });
        }
        const attachmentsPaths = attachments.map((file) => ({
            _id: new mongoose.Types.ObjectId(), 
            path: file.path,  
            url: `/uploads/${file.filename}`,  
            description: description,
            userId: userId,
            uploadedDate:  new Date().toLocaleString(),
        }));

        const existingLog = await Visitor.findById(id);

        if (!existingLog) {
            return res.status(404).json({ success: false, message: "Visitor log not found", data: null });
        }

        let updatedAttachments = existingLog.attachments || [];
        updatedAttachments = [...updatedAttachments, ...attachmentsPaths]; 

        const updatedLog = await Visitor.findByIdAndUpdate(
            id,
            { attachments: updatedAttachments },
            { new: true }
        );

        return res.status(200).json({ success: true, message: "Attachments added successfully", data: updatedLog });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: 'Internal Server Error', data: null });
    }
};

module.exports.removeAttachment = async (req, res) => {
    try {
        const { reportId, attachmentId } = req.params;

        const report = await Visitor.findById(reportId);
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

module.exports.visitorLogDelete = async (req, res) => {
    try {
        const { _id } = req.params;

        const Data = await Visitor.findByIdAndDelete(_id);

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