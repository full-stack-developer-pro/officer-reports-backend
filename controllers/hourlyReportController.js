const HourlyReport = require("../models/hourlyReportModel");
const Site = require("../models/sitesModel");
const Officer = require("../models/officersModel");
const { sendHourlyReportEmail } = require("../services/emailService");
const createNotification = require("../services/notificationService");

module.exports.createHourlyReport = async (req, res) => {
    try {
        const userId = req.info._id;
        const { clientSiteId, notes } = req.body;

        const attachments = req.files
            ? req.files.map(file => ({
                url: file.path,
                public_id: file.filename,
                resource_type: file.resource_type || "auto"
            }))
            : [];

        const hourlyReport = new HourlyReport({ userId, clientSiteId, notes, attachments });
        await hourlyReport.save();

        await createNotification({
            title: "New Hourly Report",
            message: `A new hourly report has been submitted.`,
            type: "hourly_report",
            siteId: clientSiteId,
            officerId: userId
        });

        const officerName = await Officer.findById(userId).then(officer => `${officer.firstName} ${officer.lastName}`);
        const siteName = await Site.findById(clientSiteId).then(site => site.siteName);

        await sendHourlyReportEmail({
            officerName,
            siteName,
            notes,
            attachments: attachments.map(a => a.url),
            timestamp: new Date()
        });


        res.status(201).json({ success: true, message: "Hourly report created successfully", data: hourlyReport });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};

module.exports.getHourlyReports = async (req, res) => {
    try {
        const siteId = req.params.siteId;
        const officerId = req.params.officerId;

        const reports = await HourlyReport.find({ clientSiteId: siteId, ...(officerId && { userId: officerId }) })
            .populate("userId", "firstName lastName phoneNumber")
            .populate("clientSiteId", "siteName")
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, message: "Hourly reports retrieved successfully", data: reports });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};