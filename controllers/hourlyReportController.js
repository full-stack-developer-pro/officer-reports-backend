const HourlyReport = require("../models/hourlyReportModel");
const { sendHourlyReportEmail } = require("../services/emailService");
const createNotification = require("../services/notificationService");

module.exports.createHourlyReport = async (req, res) => {
    try {
        const userId = req.info._id;
        const attachments = req.files ? req.files.map(file => file.path) : [];
        const { clientSiteId, notes } = req.body;

        const hourlyReport = new HourlyReport({ userId, clientSiteId, notes, attachments });
        await hourlyReport.save();

        await createNotification({
            title: "New Hourly Report",
            message: `A new hourly report has been submitted.`,
            type: "hourly_report",
            siteId: clientSiteId,
            officerId: userId
        });

        const officerName = req.info.name; 
        const siteName = await Site.findById(clientSiteId).then(site => site.siteName); 

        await sendHourlyReportEmail({
            officerName,
            siteName,
            notes,
            attachments,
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

        const reports = await HourlyReport.find({ clientSiteId: siteId })
            .populate("userId", "firstName lastName phoneNumber")
            .populate("clientSiteId", "siteName")
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, message: "Hourly reports retrieved successfully", data: reports });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};