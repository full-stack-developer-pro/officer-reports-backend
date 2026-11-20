const fs = require("fs");
const path = require("path");
const axios = require("axios");
const DailyActivityReport = require("../models/dailyActivityReportModel");
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const TourStop = require("../models/officerTourStopModel");
const moment = require("moment-timezone");
const Schedule = require("../models/scheduleModel");

function getBaseUrl() {
    const configuredBaseUrl = process.env.APP_URL || process.env.BASE_URL || process.env.CLIENT_URL || "";
    if (configuredBaseUrl) {
        return configuredBaseUrl.replace(/\/$/, "");
    }

    return "https://sbg.ingenioushitech.com";
}

function normalizeAttachmentUrl(attachment = {}) {
    const candidate = attachment.url || attachment.path || attachment.filePath || "";

    if (!candidate) {
        return "";
    }

    if (/^https?:\/\//i.test(candidate)) {
        return candidate;
    }

    if (candidate.startsWith("data:")) {
        return candidate;
    }

    const normalizedPath = candidate.replace(/\\/g, "/");
    const baseUrl = getBaseUrl();

    if (normalizedPath.startsWith("/")) {
        if (normalizedPath.startsWith("/uploads/")) {
            return `${baseUrl}${normalizedPath}`;
        }

        return `${baseUrl}${normalizedPath}`;
    }

    if (normalizedPath.startsWith("uploads/")) {
        return `${baseUrl}/${normalizedPath}`;
    }

    const fileName = path.basename(normalizedPath);
    if (fileName && fileName !== normalizedPath) {
        return `${baseUrl}/uploads/${fileName}`;
    }

    return `${baseUrl}/uploads/${fileName || "file"}`;
}

function getAttachmentHtml(attachments = []) {
    if (!Array.isArray(attachments) || attachments.length === 0) {
        return "<li>No attachments</li>";
    }

    return attachments
        .map((attachment) => {
            const label = attachment.name || attachment.description || attachment.filename || "Attachment";
            const href = normalizeAttachmentUrl(attachment);

            if (href) {
                return `<li><a href="${href}" target="_blank">${label}</a></li>`;
            }

            return `<li>${label}</li>`;
        })
        .join("");
}

async function buildEmailAttachments(attachments = []) {
    if (!Array.isArray(attachments) || attachments.length === 0) {
        return [];
    }

    const attachmentResults = [];

    for (const attachment of attachments) {
        const source = attachment.url || attachment.path || attachment.filePath || "";
        let fileBuffer = null;
        let fileName = attachment.name || attachment.description || attachment.filename || "attachment";
        let contentType = attachment.contentType || "application/octet-stream";

        if (source && /^https?:\/\//i.test(source)) {
            try {
                const response = await axios.get(source, { responseType: "arraybuffer" });
                fileBuffer = Buffer.from(response.data);
                const parsedUrl = new URL(source);
                fileName = attachment.name || path.basename(parsedUrl.pathname) || fileName;
                contentType = attachment.contentType || response.headers["content-type"] || contentType;
            } catch (error) {
                console.error("Failed to download attachment from URL:", error.message);
                continue;
            }
        } else if (source && fs.existsSync(source)) {
            fileBuffer = fs.readFileSync(source);
            const extension = path.extname(source).toLowerCase();
            if (extension === ".pdf") {
                contentType = "application/pdf";
            } else if ([".png", ".jpg", ".jpeg", ".gif", ".webp"].includes(extension)) {
                contentType = `image/${extension === ".jpg" || extension === ".jpeg" ? "jpeg" : extension.slice(1)}`;
            } else if (extension === ".csv") {
                contentType = "text/csv";
            } else if (extension === ".txt") {
                contentType = "text/plain";
            } else if (extension === ".docx") {
                contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            }
            fileName = attachment.name || path.basename(source);
        } else if (attachment.content) {
            fileBuffer = Buffer.from(attachment.content, "base64");
        }

        if (fileBuffer) {
            attachmentResults.push({
                content: fileBuffer.toString("base64"),
                name: fileName,
                contentType,
            });
        }
    }

    return attachmentResults;
}

async function dailyActivityTemplate(report) {
    const populated = await DailyActivityReport.findById(report._id).populate(
        "userId",
        "firstName lastName",
    );

    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;

    let shiftTime = "";
    const timeZone = clientSite?.timeZoneName || "America/Los_Angeles";
    const reportDateStr = moment(report.createdAt).tz(timeZone).format("YYYY-MM-DD");

    const schedule = await Schedule.findOne({
        officerId: report.userId,
        siteId: report.clientSiteId
    });

    if (schedule && schedule.dates && schedule.dates.length > 0) {
        const reportFakeUTC = moment.utc(moment(report.createdAt).tz(timeZone).format("YYYY-MM-DDTHH:mm:ss"));
        let matchingSchedule = schedule.dates.find(d => {
            const start = moment.utc(d.startDateTime).subtract(1, "hours");
            const end = moment.utc(d.endDateTime).add(2, "hours");
            return reportFakeUTC.isBetween(start, end, null, "[)");
        });

        if (!matchingSchedule) {
            matchingSchedule = schedule.dates.find(d =>
                moment.utc(d.date).format("YYYY-MM-DD") === reportDateStr
            );
        }

        if (matchingSchedule && matchingSchedule.startDateTime && matchingSchedule.endDateTime) {
            const startFormatted = moment.utc(matchingSchedule.startDateTime).format("YYYY-MM-DD hh:mm A");
            const endFormatted = moment.utc(matchingSchedule.endDateTime).format("YYYY-MM-DD hh:mm A");
            shiftTime = `${startFormatted} to ${endFormatted}`;
        }
    }

    const officerName = `${populated.userId?.firstName || ""} ${populated.userId?.lastName || ""}`.trim();
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Daily Activity Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (shiftTime) {
        htmlLines.push(`<p>Shift Time: ${shiftTime}</p>`);
    }

    if (report.additionalNotes && report.additionalNotes.trim()) {
        htmlLines.push(`<p>Additional Notes: ${report.additionalNotes.trim()}</p>`);
    }

    if (report.postItemsReceived && report.postItemsReceived.trim()) {
        htmlLines.push(`<p>Post Items Received: ${report.postItemsReceived.trim()}</p>`);
    }

    if (report.specialInstructions && report.specialInstructions.trim()) {
        htmlLines.push(`<p>Special Instructions: ${report.specialInstructions.trim()}</p>`);
    }

    const observationComments =
        populated.observations && populated.observations.length > 0
            ? populated.observations
                .map((obs) => obs.comment || "")
                .filter(Boolean)
                .join(", ")
            : "";
    if (observationComments.trim()) {
        htmlLines.push(`<p>Observations: ${observationComments.trim()}</p>`);
    }

    const relievingOfficerName = `${report.relievingOfficerFirstName || ""} ${report.relievingOfficerLastName || ""}`.trim();
    if (relievingOfficerName) {
        htmlLines.push(`<p>Relieving Officer: ${relievingOfficerName}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";
    const reportAttachments = populated.attachments || report.attachments || [];
    const emailAttachments = await buildEmailAttachments(reportAttachments);

    if (reportAttachments.length > 0) {
        const attachmentHtml = getAttachmentHtml(reportAttachments);
        htmlLines.push(`<p><strong>Attachments:</strong></p><ul>${attachmentHtml}</ul>`);
    }

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Daily Activity Report",
        attachments: emailAttachments,
        html: htmlLines.join("\n"),
    };
}

async function incidentReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Incident Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Incident Report",
        html: htmlLines.join("\n"),
    };
}

async function maintenanceReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Maintenance Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    if (report.details && report.details.trim()) {
        htmlLines.push(`<p>Details: ${report.details.trim()}</p>`);
    }

    if (report.notification && report.notification.trim()) {
        htmlLines.push(`<p>Notification: ${report.notification.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Maintenance Report",
        html: htmlLines.join("\n"),
    };
}

async function parkingViolationReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Parking Violation Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    const violatorName = `${report.violatorFirstName || ""} ${report.violatorLastName || ""}`.trim();
    if (violatorName) {
        htmlLines.push(`<p>Violator Name: ${violatorName}</p>`);
    }

    if (report.detail && report.detail.trim()) {
        htmlLines.push(`<p>Detail: ${report.detail.trim()}</p>`);
    }

    if (report.location && report.location.trim()) {
        htmlLines.push(`<p>Location: ${report.location.trim()}</p>`);
    }

    if (report.licensePlateNumber && report.licensePlateNumber.trim()) {
        htmlLines.push(`<p>LP Number: ${report.licensePlateNumber.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Parking Violation Report",
        html: htmlLines.join("\n"),
    };
}

async function passOnLogReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Pass On Log Entry Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    if (report.note && report.note.trim()) {
        htmlLines.push(`<p>Notes: ${report.note.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Pass On Log Entry Report.",
        html: htmlLines.join("\n"),
    };
}

async function temperatureLogReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Temperature Entry Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    if (report.temperature !== undefined && report.temperature !== null && String(report.temperature).trim()) {
        htmlLines.push(`<p>Temperature: ${String(report.temperature).trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Temperature Log Entry Report.",
        html: htmlLines.join("\n"),
    };
}

async function tourStopCheckInOutReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const tourStopId = await TourStop.findById(report.tourStopId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Tour Stop Check In Out Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    if (tourStopId?.tourStopName && tourStopId.tourStopName.trim()) {
        htmlLines.push(`<p>Tour Stop Name: ${tourStopId.tourStopName.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Tour Stop Entry Report.",
        html: htmlLines.join("\n"),
    };
}

async function truckCheckInOutReportTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Truck Check In Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    if (report.LPNumber && report.LPNumber.trim()) {
        htmlLines.push(`<p>LP Number: ${report.LPNumber.trim()}</p>`);
    }

    if (report.company && report.company.trim()) {
        htmlLines.push(`<p>Company: ${report.company.trim()}</p>`);
    }

    if (report.inDriver && report.inDriver.trim()) {
        htmlLines.push(`<p>Driver: ${report.inDriver.trim()}</p>`);
    }

    if (report.tractorNumber && report.tractorNumber.trim()) {
        htmlLines.push(`<p>Tractor Number: ${report.tractorNumber.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Truck Check In Report.",
        html: htmlLines.join("\n"),
    };
}

async function visitorLogTemplate(report) {
    const clientSite = await Site.findById(report.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;
    const officer = await Officer.findById(report.userId);

    const officerName = officer ? `${officer.firstName || ""} ${officer.lastName || ""}`.trim() : "";
    const headerName = officerName || "Officer";

    const htmlLines = [
        `<h3>New Visitor Check In Report Added By ${headerName}</h3>`
    ];

    if (officerName) {
        htmlLines.push(`<p>Officer Name: ${officerName}</p>`);
    }

    if (clientSite?.siteName && clientSite.siteName.trim()) {
        htmlLines.push(`<p>Site Name: ${clientSite.siteName.trim()}</p>`);
    }

    if (report.visitorName && report.visitorName.trim()) {
        htmlLines.push(`<p>Visitor Name: ${report.visitorName.trim()}</p>`);
    }

    if (report.destination && report.destination.trim()) {
        htmlLines.push(`<p>Destination: ${report.destination.trim()}</p>`);
    }

    if (report.company && report.company.trim()) {
        htmlLines.push(`<p>Company: ${report.company.trim()}</p>`);
    }

    if (report.inNotes && report.inNotes.trim()) {
        htmlLines.push(`<p>Entry Notes: ${report.inNotes.trim()}</p>`);
    }

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";

    return {
        to: [clientEmail, adminEmail].filter(Boolean),
        subject: "New Visitor Check In Report.",
        html: htmlLines.join("\n"),
    };
}

async function hourlyReportTemplate(data) {
    const clientSite = await Site.findById(data.clientSiteId);
    const client = clientSite ? await Client.findById(clientSite.clientId).populate("adminId") : null;

    const clientEmail = client?.emailAddress || null;
    const adminEmail = "dar@securitybasegroup.com";
    const shouldSendClientEmail = clientSite?.hourlyReportEmailEnabled === true;
    const attachments = Array.isArray(data.attachments) ? data.attachments : [];
    const emailAttachments = await buildEmailAttachments(attachments);

    const htmlLines = [
        `<div style="font-family: Arial, sans-serif; padding: 15px; color: #333;">`,
        `<h2 style="color: #5bc0de;">New Hourly Report Submitted</h2>`
    ];

    if (data.officerName && data.officerName.trim()) {
        htmlLines.push(`<p><strong>Officer:</strong> ${data.officerName.trim()}</p>`);
    }

    const siteName = (data.siteName || clientSite?.siteName || "").trim();
    if (siteName) {
        htmlLines.push(`<p><strong>Site:</strong> ${siteName}</p>`);
    }

    if (data.timestamp) {
        const timeStr = new Date(data.timestamp).toLocaleString();
        if (timeStr && timeStr !== "Invalid Date") {
            htmlLines.push(`<p><strong>Time:</strong> ${timeStr}</p>`);
        }
    }

    if (data.notes && data.notes.trim()) {
        htmlLines.push(`<p><strong>Notes:</strong></p>`);
        htmlLines.push(`<p>${data.notes.trim()}</p>`);
    }

    if (attachments.length > 0) {
        const attachmentHtml = getAttachmentHtml(attachments);
        htmlLines.push(`<p><strong>Attachments:</strong></p>`);
        htmlLines.push(`<ul>${attachmentHtml}</ul>`);
    }

    htmlLines.push(`</div>`);

    return {
        to: [shouldSendClientEmail && clientEmail ? clientEmail : null, adminEmail].filter(Boolean),
        subject: `📝 New Hourly Report - ${data.officerName}`,
        attachments: emailAttachments,
        html: htmlLines.join("\n"),
    };
}

function escapeHtml(str) {
    if (!str) return '-';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function populateQuoteReminderTemplate(template, data) {
    return template
        .replace(/\{\{name\}\}/g, escapeHtml(data.name) || '-')
        .replace(/\{\{company\}\}/g, escapeHtml(data.company) || '-')
        .replace(/\{\{email\}\}/g, escapeHtml(data.email) || '-')
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNumber) || '-')
        .replace(/\{\{location\}\}/g, escapeHtml(data.location) || '-')
        .replace(/\{\{service\}\}/g, escapeHtml(data.selectService) || '-')
        .replace(/\{\{reminderComment\}\}/g, escapeHtml(data.reminderComment) || 'No comment provided')
        .replace(
            /\{\{quoteLink\}\}/g,
            data.url || 'https://sbg-leads-panel.vercel.app/quote-submissions'
        )
        .replace(/\{\{customerEmail\}\}/g, data.email || '');
}

const QUOTE_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Quote Follow-Up Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 26px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255, 255, 255, 0.85);
            font-size: 16px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .info-row {
            margin-bottom: 20px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 120px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
        }

        .comment-box {
            background: #f0f7ff;
            border-left: 4px solid #2a5298;
            padding: 20px;
            margin: 24px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #1e3c72;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 30px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #2a5298;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn:hover,
        .btn:active,
        .btn:visited {
            color: #ffffff !important;
            text-decoration: none !important;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .btn-light:hover,
        .btn-light:active,
        .btn-light:visited {
            color: #1e3c72 !important;
            text-decoration: none !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>
    <div class="email-container">

        <div class="email-header">
            <h1>📋 Quote Follow-Up Reminder</h1>
            <p>Quote review required</p>
        </div>

        <div class="email-content">

            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">{{name}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Company:</div>
                <div class="info-value">{{company}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Location:</div>
                <div class="info-value">{{location}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Service:</div>
                <div class="info-value">{{service}}</div>
            </div>

            <div class="comment-box">
                <strong>📌 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{quoteLink}}"
                    class="btn"
                    style="color:#ffffff !important; text-decoration:none !important;"
                >
                    📄 View Quote
                </a>

                <a
                    href="mailto:{{customerEmail}}?subject=Follow-up on your quote"
                    class="btn btn-light"
                    style="color:#1e3c72 !important; text-decoration:none !important;"
                >
                    ✉️ Contact Customer
                </a>

            </div>

        </div>

        <div class="email-footer">
            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder.
                Please do not reply directly to this email.
            </p>
        </div>

    </div>
</body>
</html>
`;

function populatePhoneCallLeadTemplate(template, data) {
    return template
        .replace(/\{\{name\}\}/g, escapeHtml(data.name))
        .replace(/\{\{company\}\}/g, escapeHtml(data.company))
        .replace(/\{\{email\}\}/g, escapeHtml(data.email))
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNumber))
        .replace(/\{\{location\}\}/g, escapeHtml(data.location))
        .replace(/\{\{service\}\}/g, escapeHtml(data.selectService))
        .replace(/\{\{guardNeeds\}\}/g, escapeHtml(data.guardNeeds))
        .replace(/\{\{notes\}\}/g, escapeHtml(data.notes || 'No notes added'))
        .replace(/\{\{type\}\}/g, escapeHtml(data.type))
        .replace(/\{\{status\}\}/g, escapeHtml(data.status))
        .replace(
            /\{\{reminderComment\}\}/g,
            escapeHtml(data.reminderComment || 'No comment provided')
        )
        .replace(
            /\{\{leadLink\}\}/g,
            data.url ||
            'https://sbg-leads-panel.vercel.app/phone-call-leads'
        )
        .replace(
            /\{\{customerEmail\}\}/g,
            data.email || ''
        );
}

const PHONE_CALL_LEAD_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Phone Call Lead Follow-Up Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #0f172a 0%, #1e40af 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 26px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255, 255, 255, 0.85);
            font-size: 16px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }

        .info-row {
            margin-bottom: 18px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 140px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
            word-break: break-word;
        }

        .comment-box {
            background: #f0f7ff;
            border-left: 4px solid #1e40af;
            padding: 20px;
            margin: 28px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #1e3c72;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 35px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #1e40af;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn:hover,
        .btn:active,
        .btn:visited {
            color: #ffffff !important;
            text-decoration: none !important;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .btn-light:hover,
        .btn-light:active,
        .btn-light:visited {
            color: #1e3c72 !important;
            text-decoration: none !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>

    <div class="email-container">

        <div class="email-header">
            <h1>📞 Phone Call Lead Reminder</h1>
            <p>Lead follow-up action required</p>
        </div>

        <div class="email-content">

            <div class="section-title">
                Lead Information
            </div>

            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">{{name}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Company:</div>
                <div class="info-value">{{company}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Location:</div>
                <div class="info-value">{{location}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Service:</div>
                <div class="info-value">{{service}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Guard Needs:</div>
                <div class="info-value">{{guardNeeds}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Lead Type:</div>
                <div class="info-value">{{type}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Status:</div>
                <div class="info-value">{{status}}</div>
            </div>

            <div class="comment-box">
                <strong>📝 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="comment-box">
                <strong>📋 Lead Notes</strong>
                <p>{{notes}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{leadLink}}"
                    class="btn"
                    style="color:#ffffff !important; text-decoration:none !important;"
                >
                    📄 View Lead
                </a>

                <a
                    href="mailto:{{customerEmail}}?subject=Follow-up regarding your inquiry"
                    class="btn btn-light"
                    style="color:#1e3c72 !important; text-decoration:none !important;"
                >
                    ✉️ Contact Lead
                </a>

            </div>

        </div>

        <div class="email-footer">

            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </div>

</body>
</html>
`;

function populateEmailEnquiryLeadTemplate(template, data) {
    return template
        .replace(/\{\{name\}\}/g, escapeHtml(data.name))
        .replace(/\{\{company\}\}/g, escapeHtml(data.company))
        .replace(/\{\{email\}\}/g, escapeHtml(data.email))
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNumber))
        .replace(/\{\{location\}\}/g, escapeHtml(data.location))
        .replace(/\{\{service\}\}/g, escapeHtml(data.selectService))
        .replace(/\{\{guardNeeds\}\}/g, escapeHtml(data.guardNeeds))
        .replace(
            /\{\{notes\}\}/g,
            escapeHtml(data.notes || 'No notes added')
        )
        .replace(/\{\{type\}\}/g, escapeHtml(data.type))
        .replace(/\{\{status\}\}/g, escapeHtml(data.status))
        .replace(
            /\{\{reminderComment\}\}/g,
            escapeHtml(data.reminderComment || 'No comment provided')
        )
        .replace(
            /\{\{leadLink\}\}/g,
            data.url ||
            'https://sbg-leads-panel.vercel.app/email-enquiry-leads'
        )
        .replace(
            /\{\{customerEmail\}\}/g,
            data.email || ''
        );
}

const EMAIL_ENQUIRY_LEAD_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Email Enquiry Lead Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 26px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255, 255, 255, 0.85);
            font-size: 16px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }

        .info-row {
            margin-bottom: 18px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 140px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
            word-break: break-word;
        }

        .comment-box {
            background: #f0f7ff;
            border-left: 4px solid #2563eb;
            padding: 20px;
            margin: 28px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #1e3c72;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 35px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #2563eb;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn:hover,
        .btn:active,
        .btn:visited {
            color: #ffffff !important;
            text-decoration: none !important;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .btn-light:hover,
        .btn-light:active,
        .btn-light:visited {
            color: #1e3c72 !important;
            text-decoration: none !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>

    <div class="email-container">

        <div class="email-header">
            <h1>📧 Email Enquiry Reminder</h1>
            <p>Email enquiry follow-up required</p>
        </div>

        <div class="email-content">

            <div class="section-title">
                Enquiry Information
            </div>

            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">{{name}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Company:</div>
                <div class="info-value">{{company}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Location:</div>
                <div class="info-value">{{location}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Service:</div>
                <div class="info-value">{{service}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Guard Needs:</div>
                <div class="info-value">{{guardNeeds}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Lead Type:</div>
                <div class="info-value">{{type}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Status:</div>
                <div class="info-value">{{status}}</div>
            </div>

            <div class="comment-box">
                <strong>📝 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="comment-box">
                <strong>📋 Enquiry Notes</strong>
                <p>{{notes}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{leadLink}}"
                    class="btn"
                    style="color:#ffffff !important; text-decoration:none !important;"
                >
                    📄 View Enquiry
                </a>

                <a
                    href="mailto:{{customerEmail}}?subject=Follow-up regarding your enquiry"
                    class="btn btn-light"
                    style="color:#1e3c72 !important; text-decoration:none !important;"
                >
                    ✉️ Contact Customer
                </a>

            </div>

        </div>

        <div class="email-footer">

            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </div>

</body>
</html>
`;

function populateOpenEmailLeadTemplate(template, data) {
    return template
        .replace(/\{\{name\}\}/g, escapeHtml(data.name))
        .replace(/\{\{company\}\}/g, escapeHtml(data.company))
        .replace(/\{\{email\}\}/g, escapeHtml(data.email))
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNumber))
        .replace(/\{\{location\}\}/g, escapeHtml(data.location))
        .replace(/\{\{industry\}\}/g, escapeHtml(data.industry))
        .replace(/\{\{guardNeeds\}\}/g, escapeHtml(data.guardNeeds))
        .replace(
            /\{\{notes\}\}/g,
            escapeHtml(data.notes || 'No notes added')
        )
        .replace(/\{\{type\}\}/g, escapeHtml(data.type))
        .replace(/\{\{status\}\}/g, escapeHtml(data.status))
        .replace(
            /\{\{reminderComment\}\}/g,
            escapeHtml(data.reminderComment || 'No comment provided')
        )
        .replace(
            /\{\{leadLink\}\}/g,
            data.url ||
            'https://sbg-leads-panel.vercel.app/open-emails-leads'
        )
        .replace(
            /\{\{customerEmail\}\}/g,
            data.email || ''
        );
}

const OPEN_EMAIL_LEAD_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Open Email Lead Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #111827 0%, #7c3aed 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 26px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255, 255, 255, 0.85);
            font-size: 16px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }

        .info-row {
            margin-bottom: 18px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 140px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
            word-break: break-word;
        }

        .comment-box {
            background: #f5f3ff;
            border-left: 4px solid #7c3aed;
            padding: 20px;
            margin: 28px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #4c1d95;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 35px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #7c3aed;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn:hover,
        .btn:active,
        .btn:visited {
            color: #ffffff !important;
            text-decoration: none !important;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .btn-light:hover,
        .btn-light:active,
        .btn-light:visited {
            color: #1e3c72 !important;
            text-decoration: none !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>

    <div class="email-container">

        <div class="email-header">
            <h1>📨 Open Email Lead Reminder</h1>
            <p>Open email lead follow-up required</p>
        </div>

        <div class="email-content">

            <div class="section-title">
                Lead Information
            </div>

            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">{{name}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Company:</div>
                <div class="info-value">{{company}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Location:</div>
                <div class="info-value">{{location}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Industry:</div>
                <div class="info-value">{{industry}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Guard Needs:</div>
                <div class="info-value">{{guardNeeds}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Lead Type:</div>
                <div class="info-value">{{type}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Status:</div>
                <div class="info-value">{{status}}</div>
            </div>

            <div class="comment-box">
                <strong>📝 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="comment-box">
                <strong>📋 Lead Notes</strong>
                <p>{{notes}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{leadLink}}"
                    class="btn"
                    style="color:#ffffff !important; text-decoration:none !important;"
                >
                    📄 View Lead
                </a>

                <a
                    href="mailto:{{customerEmail}}?subject=Follow-up regarding your open email enquiry"
                    class="btn btn-light"
                    style="color:#1e3c72 !important; text-decoration:none !important;"
                >
                    ✉️ Contact Customer
                </a>

            </div>

        </div>

        <div class="email-footer">

            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </div>

</body>
</html>
`;

function populateSentEmailLeadTemplate(template, data) {
    return template
        .replace(/\{\{name\}\}/g, escapeHtml(data.name))
        .replace(/\{\{company\}\}/g, escapeHtml(data.company))
        .replace(/\{\{email\}\}/g, escapeHtml(data.email))
        .replace(/\{\{senderEmail\}\}/g, escapeHtml(data.senderEmail || ''))
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNumber))
        .replace(/\{\{location\}\}/g, escapeHtml(data.location))
        .replace(/\{\{industry\}\}/g, escapeHtml(data.industry))
        .replace(/\{\{guardNeeds\}\}/g, escapeHtml(data.guardNeeds))
        .replace(
            /\{\{notes\}\}/g,
            escapeHtml(data.notes || 'No notes added')
        )
        .replace(/\{\{type\}\}/g, escapeHtml(data.type))
        .replace(/\{\{status\}\}/g, escapeHtml(data.status))
        .replace(
            /\{\{reminderComment\}\}/g,
            escapeHtml(data.reminderComment || 'No comment provided')
        )
        .replace(
            /\{\{leadLink\}\}/g,
            data.url ||
            'https://sbg-leads-panel.vercel.app/sent-email-leads'
        )
        .replace(
            /\{\{customerEmail\}\}/g,
            data.email || ''
        );
}

const SENT_EMAIL_LEAD_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sent Email Lead Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #111827 0%, #7c3aed 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 26px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255, 255, 255, 0.85);
            font-size: 16px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }

        .info-row {
            margin-bottom: 18px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 140px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
            word-break: break-word;
        }

        .comment-box {
            background: #f5f3ff;
            border-left: 4px solid #7c3aed;
            padding: 20px;
            margin: 28px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #4c1d95;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 35px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #7c3aed;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn:hover,
        .btn:active,
        .btn:visited {
            color: #ffffff !important;
            text-decoration: none !important;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .btn-light:hover,
        .btn-light:active,
        .btn-light:visited {
            color: #1e3c72 !important;
            text-decoration: none !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>

    <div class="email-container">

        <div class="email-header">
            <h1>📨 Sent Email Lead Reminder</h1>
            <p>Sent email lead follow-up required</p>
        </div>

        <div class="email-content">

            <div class="section-title">
                Lead Information
            </div>

            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">{{name}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Company:</div>
                <div class="info-value">{{company}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Sender Email:</div>
                <div class="info-value">{{senderEmail}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Location:</div>
                <div class="info-value">{{location}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Industry:</div>
                <div class="info-value">{{industry}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Guard Needs:</div>
                <div class="info-value">{{guardNeeds}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Lead Type:</div>
                <div class="info-value">{{type}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Status:</div>
                <div class="info-value">{{status}}</div>
            </div>

            <div class="comment-box">
                <strong>📝 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="comment-box">
                <strong>📋 Lead Notes</strong>
                <p>{{notes}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{leadLink}}"
                    class="btn"
                    style="color:#ffffff !important; text-decoration:none !important;"
                >
                    📄 View Lead
                </a>

                <a
                    href="mailto:{{customerEmail}}?subject=Follow-up regarding your sent email lead"
                    class="btn btn-light"
                    style="color:#1e3c72 !important; text-decoration:none !important;"
                >
                    ✉️ Contact Customer
                </a>

            </div>

        </div>

        <div class="email-footer">

            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </div>

</body>
</html>
`;

function populateContractorTemplate(template, data) {
    return template
        .replace(/\{\{name\}\}/g, escapeHtml(data.name))
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNo))
        .replace(/\{\{email\}\}/g, escapeHtml(data.email))
        .replace(/\{\{address\}\}/g, escapeHtml(data.contractorAddress))
        .replace(/\{\{city\}\}/g, escapeHtml(data.city))
        .replace(/\{\{state\}\}/g, escapeHtml(data.state))
        .replace(/\{\{country\}\}/g, escapeHtml(data.country))
        .replace(/\{\{zipcode\}\}/g, escapeHtml(data.zipcode))
        .replace(
            /\{\{guardsRequired\}\}/g,
            escapeHtml(
                data.noOfGuardRequired
                    ? data.noOfGuardRequired.toString()
                    : "-"
            )
        )
        .replace(
            /\{\{securityType\}\}/g,
            escapeHtml(data.typeOfSecurity)
        )
        .replace(/\{\{startDate\}\}/g, escapeHtml(data.startDate))
        .replace(/\{\{endDate\}\}/g, escapeHtml(data.endDate))
        .replace(/\{\{startTime\}\}/g, escapeHtml(data.startTime))
        .replace(/\{\{endTime\}\}/g, escapeHtml(data.endTime))
        .replace(
            /\{\{message\}\}/g,
            escapeHtml(data.message || "No message added")
        )
        .replace(
            /\{\{reminderComment\}\}/g,
            escapeHtml(data.reminderComment || "No comment provided")
        )
        .replace(
            /\{\{contractorLink\}\}/g,
            data.url ||
            "https://sbg-leads-panel.vercel.app/contractors"
        )
        .replace(
            /\{\{customerEmail\}\}/g,
            data.email || ""
        );
}

const CONTRACTOR_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Contractor Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 650px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 28px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255,255,255,0.85);
            font-size: 15px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }

        .info-row {
            margin-bottom: 18px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 180px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
            word-break: break-word;
        }

        .comment-box {
            background: #eff6ff;
            border-left: 4px solid #2563eb;
            padding: 20px;
            margin: 28px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #1d4ed8;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 35px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #2563eb;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn:hover,
        .btn:visited,
        .btn:active {
            color: #ffffff !important;
            text-decoration: none !important;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .btn-light:hover,
        .btn-light:visited,
        .btn-light:active {
            color: #1e3c72 !important;
            text-decoration: none !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>

    <div class="email-container">

        <div class="email-header">
            <h1>👷 Contractor Reminder</h1>
            <p>Contractor follow-up reminder notification</p>
        </div>

        <div class="email-content">

            <div class="section-title">
                Contractor Information
            </div>

            <div class="info-row">
                <div class="info-label">Name:</div>
                <div class="info-value">{{name}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone Number:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Address:</div>
                <div class="info-value">{{address}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">City:</div>
                <div class="info-value">{{city}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">State:</div>
                <div class="info-value">{{state}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Country:</div>
                <div class="info-value">{{country}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Zipcode:</div>
                <div class="info-value">{{zipcode}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Guards Required:</div>
                <div class="info-value">{{guardsRequired}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Security Type:</div>
                <div class="info-value">{{securityType}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Start Date:</div>
                <div class="info-value">{{startDate}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">End Date:</div>
                <div class="info-value">{{endDate}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Start Time:</div>
                <div class="info-value">{{startTime}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">End Time:</div>
                <div class="info-value">{{endTime}}</div>
            </div>

            <div class="comment-box">
                <strong>📝 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="comment-box">
                <strong>📋 Contractor Message</strong>
                <p>{{message}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{contractorLink}}"
                    class="btn"
                >
                    📄 View Contractor
                </a>

                <a
                    href="mailto:{{customerEmail}}?subject=Follow-up regarding your contractor enquiry"
                    class="btn btn-light"
                >
                    ✉️ Contact Contractor
                </a>

            </div>

        </div>

        <div class="email-footer">

            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </div>

</body>
</html>
`;

function populateSecurityGuardTemplate(template, data) {
    const fullName = [
        data.firstName,
        data.middleName,
        data.lastName,
    ]
        .filter(Boolean)
        .join(" ");

    return template
        .replace(/\{\{fullName\}\}/g, escapeHtml(fullName))
        .replace(/\{\{email\}\}/g, escapeHtml(data.email || "-"))
        .replace(/\{\{phone\}\}/g, escapeHtml(data.phone || "-"))
        .replace(/\{\{address\}\}/g, escapeHtml(data.address || "-"))
        .replace(/\{\{city\}\}/g, escapeHtml(data.city || "-"))
        .replace(/\{\{state\}\}/g, escapeHtml(data.state || "-"))
        .replace(/\{\{zipCode\}\}/g, escapeHtml(data.zipCode || "-"))
        .replace(
            /\{\{dateOfBirth\}\}/g,
            escapeHtml(
                data.dateOfBirth
                    ? new Date(data.dateOfBirth).toLocaleDateString()
                    : "-"
            )
        )
        .replace(
            /\{\{armedStatus\}\}/g,
            escapeHtml(data.armedStatus || "unarmed")
        )
        .replace(
            /\{\{licenseNumber\}\}/g,
            escapeHtml(data.licenseNumber || "-")
        )
        .replace(
            /\{\{licenseState\}\}/g,
            escapeHtml(data.licenseState || "-")
        )
        .replace(
            /\{\{licenseExpiry\}\}/g,
            escapeHtml(
                data.licenseExpiry
                    ? new Date(data.licenseExpiry).toLocaleDateString()
                    : "-"
            )
        )
        .replace(
            /\{\{emergencyContact\}\}/g,
            escapeHtml(data.emergencyContact || "-")
        )
        .replace(
            /\{\{emergencyPhone\}\}/g,
            escapeHtml(data.emergencyPhone || "-")
        )
        .replace(
            /\{\{emergencyRelationship\}\}/g,
            escapeHtml(
                data.emergencyContactRelationship || "-"
            )
        )
        .replace(
            /\{\{availabilityDays\}\}/g,
            escapeHtml(
                data.availability?.availableDays?.length
                    ? data.availability.availableDays.join(", ")
                    : "-"
            )
        )
        .replace(
            /\{\{preferredShifts\}\}/g,
            escapeHtml(
                data.availability?.preferredShifts?.length
                    ? data.availability.preferredShifts.join(", ")
                    : "-"
            )
        )
        .replace(
            /\{\{hoursPerWeek\}\}/g,
            escapeHtml(
                data.availability?.hoursPerWeek
                    ? data.availability.hoursPerWeek.toString()
                    : "-"
            )
        )
        .replace(
            /\{\{guardStatus\}\}/g,
            escapeHtml(data.status || "-")
        )
        .replace(
            /\{\{reminderComment\}\}/g,
            escapeHtml(
                data.reminderComment || "No reminder comment provided"
            )
        )
        .replace(
            /\{\{guardLink\}\}/g,
            data.url ||
            "https://sbg-job-requests-panel.vercel.app/job-applications"
        )
        .replace(
            /\{\{contactEmail\}\}/g,
            data.email || ""
        );
}

const SECURITY_GUARD_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Security Guard Reminder</title>

    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI',
                Roboto, Helvetica, Arial, sans-serif;
            line-height: 1.5;
            padding: 20px 0;
        }

        .email-container {
            max-width: 650px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .email-header {
            background: linear-gradient(135deg, #0f172a 0%, #2563eb 100%);
            padding: 32px 24px;
            text-align: center;
        }

        .email-header h1 {
            color: #ffffff;
            font-size: 28px;
            font-weight: 600;
        }

        .email-header p {
            color: rgba(255,255,255,0.85);
            font-size: 15px;
            margin-top: 8px;
        }

        .email-content {
            padding: 32px 28px;
        }

        .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }

        .info-row {
            margin-bottom: 18px;
            border-bottom: 1px solid #e9edf2;
            padding-bottom: 12px;
            display: flex;
            flex-wrap: wrap;
        }

        .info-label {
            width: 200px;
            font-weight: 600;
            color: #1e3c72;
        }

        .info-value {
            flex: 1;
            color: #2c3e50;
            word-break: break-word;
        }

        .comment-box {
            background: #eff6ff;
            border-left: 4px solid #2563eb;
            padding: 20px;
            margin: 28px 0 20px;
            border-radius: 12px;
        }

        .comment-box strong {
            display: block;
            margin-bottom: 8px;
            color: #1d4ed8;
        }

        .comment-box p {
            color: #2c3e50;
        }

        .action-buttons {
            text-align: center;
            margin: 35px 0 20px;
        }

        .btn {
            display: inline-block;
            background: #2563eb;
            color: #ffffff !important;
            text-decoration: none !important;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            font-size: 15px;
            margin: 0 6px 10px;
        }

        .btn-light {
            background: #eef2f8;
            color: #1e3c72 !important;
        }

        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }

        .email-footer p {
            margin-bottom: 6px;
        }

        @media only screen and (max-width: 600px) {
            .email-content {
                padding: 24px 20px;
            }

            .info-row {
                flex-direction: column;
            }

            .info-label {
                width: auto;
                margin-bottom: 4px;
            }

            .btn {
                display: block;
                margin: 10px 20px;
            }
        }
    </style>
</head>

<body>

    <div class="email-container">

        <div class="email-header">
            <h1>🛡️ Security Guard Job Application Reminder</h1>
            <p>Follow-up notification for security guard job application</p>
        </div>

        <div class="email-content">

            <div class="section-title">
                Guard Information
            </div>

            <div class="info-row">
                <div class="info-label">Full Name:</div>
                <div class="info-value">{{fullName}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{email}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Phone:</div>
                <div class="info-value">{{phone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Date of Birth:</div>
                <div class="info-value">{{dateOfBirth}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Address:</div>
                <div class="info-value">{{address}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">City:</div>
                <div class="info-value">{{city}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">State:</div>
                <div class="info-value">{{state}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Zip Code:</div>
                <div class="info-value">{{zipCode}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Armed Status:</div>
                <div class="info-value">{{armedStatus}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">License Number:</div>
                <div class="info-value">{{licenseNumber}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">License State:</div>
                <div class="info-value">{{licenseState}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">License Expiry:</div>
                <div class="info-value">{{licenseExpiry}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Emergency Contact:</div>
                <div class="info-value">{{emergencyContact}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Emergency Phone:</div>
                <div class="info-value">{{emergencyPhone}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Relationship:</div>
                <div class="info-value">{{emergencyRelationship}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Preferred Shifts:</div>
                <div class="info-value">{{preferredShifts}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Available Days:</div>
                <div class="info-value">{{availabilityDays}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Hours Per Week:</div>
                <div class="info-value">{{hoursPerWeek}}</div>
            </div>

            <div class="info-row">
                <div class="info-label">Current Status:</div>
                <div class="info-value">{{guardStatus}}</div>
            </div>

            <div class="comment-box">
                <strong>📝 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>

            <div class="action-buttons">

                <a
                    href="{{guardLink}}"
                    class="btn"
                >
                    👁️ View Guard Details
                </a>

                <a
                    href="mailto:{{contactEmail}}?subject=Security Guard Follow-up"
                    class="btn btn-light"
                >
                    ✉️ Contact Guard
                </a>

            </div>

        </div>

        <div class="email-footer">

            <p>
                <strong>Security Base Group</strong>
                — Professional Security Solutions
            </p>

            <p style="font-size: 11px; color: #8a99aa;">
                This is an automated reminder notification.
                Please do not reply directly to this email.
            </p>

        </div>

    </div>

</body>
</html>
`;

const automatedContractEmailTemplate = (signingLink) => ({
    subject: "Action requested: Please review and sign your contract",
    text: [
        "Hello,",
        "",
        "We have attached the contract PDF for your review. When you are ready, please review and sign it using the link below:",
        "",
        signingLink,
        "",
        "The contract PDF is also attached to this email for your reference.",
        "",
        "Kind regards,",
        "Security Base Group",
    ].join("\n"),
    html: `
        <div style="margin:0;padding:32px 16px;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#263238;">
            <div style="max-width:600px;margin:0 auto;padding:32px;background-color:#ffffff;border:1px solid #e1e6eb;border-radius:8px;">
                <h1 style="margin:0 0 24px;font-size:22px;line-height:1.3;color:#173b57;">Contract review and signature requested</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hello,</p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;">We have attached the contract PDF for your review. When you are ready, please review and sign it using the secure online signing link below.</p>
                <p style="margin:0 0 24px;text-align:center;">
                    <a href="${escapeHtml(signingLink)}" style="display:inline-block;padding:13px 22px;background-color:#1769aa;border-radius:4px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;">Review and sign contract</a>
                </p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#52616b;">If the button does not work, copy and paste this link into your browser:</p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;"><a href="${escapeHtml(signingLink)}" style="color:#1769aa;">${escapeHtml(signingLink)}</a></p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;">The contract PDF is attached to this email for your reference.</p>
                <p style="margin:0;font-size:14px;line-height:1.6;">Kind regards,<br><strong>Security Base Group</strong></p>
            </div>
        </div>
    `,
});

const automatedPaymentPdfEmailTemplate = (signingLink) => ({
    subject: "Action requested: Please review and sign your payment document",
    text: [
        "Hello,",
        "",
        "Please review the attached payment document. When you are ready, use the secure link below to review and sign it:",
        "",
        signingLink,
        "",
        "The payment document is also attached for your reference.",
        "",
        "Kind regards,",
        "Security Base Group",
    ].join("\n"),
    html: `
        <div style="margin:0;padding:32px 16px;background-color:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#263238;">
            <div style="max-width:600px;margin:0 auto;padding:32px;background-color:#ffffff;border:1px solid #e1e6eb;border-radius:8px;">
                <h1 style="margin:0 0 24px;font-size:22px;line-height:1.3;color:#173b57;">Payment document review and signature requested</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hello,</p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;">Please review the attached payment document. When you are ready, use the secure link below to review and sign it.</p>
                <p style="margin:0 0 24px;text-align:center;">
                    <a href="${escapeHtml(signingLink)}" style="display:inline-block;padding:13px 22px;background-color:#1769aa;border-radius:4px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;">Review and sign payment document</a>
                </p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#52616b;">If the button does not work, copy and paste this link into your browser:</p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;"><a href="${escapeHtml(signingLink)}" style="color:#1769aa;">${escapeHtml(signingLink)}</a></p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;">The payment document is attached for your reference.</p>
                <p style="margin:0;font-size:14px;line-height:1.6;">Kind regards,<br><strong>Security Base Group</strong></p>
            </div>
        </div>
    `,
});

module.exports = {
    dailyActivityTemplate,
    incidentReportTemplate,
    maintenanceReportTemplate,
    parkingViolationReportTemplate,
    passOnLogReportTemplate,
    temperatureLogReportTemplate,
    tourStopCheckInOutReportTemplate,
    truckCheckInOutReportTemplate,
    visitorLogTemplate,
    hourlyReportTemplate,

    populateQuoteReminderTemplate,
    QUOTE_REMINDER_TEMPLATE,
    populatePhoneCallLeadTemplate,
    PHONE_CALL_LEAD_REMINDER_TEMPLATE,
    populateEmailEnquiryLeadTemplate,
    EMAIL_ENQUIRY_LEAD_REMINDER_TEMPLATE,
    populateOpenEmailLeadTemplate,
    OPEN_EMAIL_LEAD_REMINDER_TEMPLATE,
    populateSentEmailLeadTemplate,
    SENT_EMAIL_LEAD_REMINDER_TEMPLATE,
    populateContractorTemplate,
    CONTRACTOR_REMINDER_TEMPLATE,
    populateSecurityGuardTemplate,
    SECURITY_GUARD_REMINDER_TEMPLATE,
    automatedContractEmailTemplate,
    automatedPaymentPdfEmailTemplate,
};