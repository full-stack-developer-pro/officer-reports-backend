const DailyActivityReport = require("../models/dailyActivityReportModel");
const Site = require("../models/sitesModel");
const Client = require("../models/clientModel");
const Officer = require("../models/officersModel");
const TourStop = require("../models/officerTourStopModel");

async function dailyActivityTemplate(report) {
  const populated = await DailyActivityReport.findById(report._id).populate(
    "userId",
    "firstName lastName",
  );

  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");

  const observationComments =
    populated.observations && populated.observations.length > 0
      ? populated.observations
        .map((obs) => obs.comment || "")
        .filter(Boolean)
        .join(", ")
      : "No observations provided.";

  const clientEmail = client?.emailAddress || null;
  // const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], //[clientEmail, adminEmail].filter(e => !!e),
    subject: "New Daily Activity Report",
    html: `
            <h3>New Daily Activity Report Added By ${populated.userId.firstName}</h3>
            <p>Officer Name: ${populated.userId.firstName} ${populated.userId.lastName}</p>
            <p>Additional Notes: ${report.additionalNotes}</p>
            <p>Post Items Received: ${report.postItemsReceived}</p>
            <p>Post Shift: ${report.postShift}</p>
            <p>Special Instructions: ${report.specialInstructions}</p>
            <p>Observations: ${observationComments}</p>
            <p>Relieving Officer: ${report.relievingOfficerFirstName} ${report.relievingOfficerLastName}</p>
        `,
  };
}

async function incidentReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  // const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Incident Report",
    html: `
        <h3>New Incident Report Added By ${officer.firstName}</h3>
        <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
        <p>Site Name: ${clientSite.siteName}</p>
    `,
  };
}

async function maintenanceReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Maintenance Report",
    html: `
                <h3>New Maintenance Report Added By ${officer.firstName}</h3>
                <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
                <p>Site Name: ${clientSite.siteName}</p>
                <p>Details: ${report.details}</p>
                <p>Notification: ${report.notification}</p>
            `,
  };
}

async function parkingViolationReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  // const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Parking Violation Report",
    html: `
            <h3>New Parking Violation Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Violator Name: ${report.violatorFirstName} ${report.violatorLastName}</p>
            <p>Detail: ${report.detail}</p>
            <p>Location: ${report.location}</p>
            <p>LP Number: ${report.licensePlateNumber}</p>
        `,
  };
}

async function passOnLogReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Pass On Log Entry Report.",
    html: `
            <h3>New Pass On Log Entry Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>PostShift: ${report.postShift}</p>
            <p>Notes: ${report.note}</p>
        `,
  };
}

async function temperatureLogReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Temperature Log Entry Report.",
    html: `
            <h3>New Temperature Entry Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Temperature: ${report.temperature}</p>
        `,
  };
}

async function tourStopCheckInOutReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const tourStopId = await TourStop.findById(report.tourStopId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Tour Stop Entry Report.",
    html: `
            <h3>New Tour Stop Check In Out Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Tour Stop Name: ${tourStopId.tourStopName}</p>
        `,
  };
}

async function truckCheckInOutReportTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Truck Check In Report.",
    html: `
            <h3>New Truck Check In Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>LP Number: ${report.LPNumber}</p>
            <p>Company: ${report.company}</p>
            <p>Driver: ${report.inDriver}</p>
            <p>Tractor Number: ${report.tractorNumber}</p>
        `,
  };
}

async function visitorLogTemplate(report) {
  const clientSite = await Site.findById(report.clientSiteId);
  const client = await Client.findById(clientSite.clientId).populate("adminId");
  const officer = await Officer.findById(report.userId);

  const clientEmail = client?.emailAddress || null;
  //   const adminEmail = "teamsupport@securitybasegroup.com";
  const adminEmail = "dar@securitybasegroup.com";

  return {
    to: [adminEmail], // [clientEmail, adminEmail].filter(e => !!e),
    subject: "New Visitor Check In Report.",
    html: `
            <h3>New Visitor Check In Report Added By ${officer.firstName}</h3>
            <p>Officer Name: ${officer.firstName} ${officer.lastName}</p>
            <p>Site Name: ${clientSite.siteName}</p>
            <p>Visitor Name: ${report.visitorName}</p>
            <p>Destination: ${report.destination}</p>
            <p>Company: ${report.company}</p>
            <p>Entry Notes: ${report.inNotes}</p>
        `,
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

function populateTemplate(template, data) {
  return template
    .replace(/\{\{name\}\}/g, escapeHtml(data.name) || '-')
    .replace(/\{\{company\}\}/g, escapeHtml(data.company) || '-')
    .replace(/\{\{email\}\}/g, escapeHtml(data.email) || '-')
    .replace(/\{\{phone\}\}/g, escapeHtml(data.phoneNumber) || '-')
    .replace(/\{\{location\}\}/g, escapeHtml(data.location) || '-')
    .replace(/\{\{service\}\}/g, escapeHtml(data.selectService) || '-')
    .replace(/\{\{reminderComment\}\}/g, escapeHtml(data.reminderComment) || 'No comment provided')
    .replace(/\{\{quoteLink\}\}/g, data.url || '#')
    .replace(/\{\{customerEmail\}\}/g, data.email || '');
}

const QUOTE_REMINDER_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Quote Follow‑Up Reminder</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            background-color: #f4f7fc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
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
            color: rgba(255,255,255,0.85);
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
        .action-buttons {
            text-align: center;
            margin: 30px 0 20px;
        }
        .btn {
            display: inline-block;
            background: #2a5298;
            color: #ffffff;
            text-decoration: none;
            padding: 12px 28px;
            border-radius: 40px;
            font-weight: 600;
            margin: 0 6px 10px;
        }
        .btn-light {
            background: #eef2f8;
            color: #1e3c72;
        }
        .email-footer {
            background: #f9fbfd;
            padding: 20px 28px;
            text-align: center;
            border-top: 1px solid #e9edf2;
            font-size: 12px;
            color: #6c7a8a;
        }
        @media only screen and (max-width: 600px) {
            .email-content { padding: 24px 20px; }
            .info-row { flex-direction: column; }
            .info-label { width: auto; margin-bottom: 4px; }
            .btn { display: block; margin: 10px 20px; }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <div class="email-header">
            <h1>📋 Follow‑Up Reminder</h1>
            <p>Quote review required</p>
        </div>
        <div class="email-content">
            <div class="info-row"><div class="info-label">Name:</div><div class="info-value">{{name}}</div></div>
            <div class="info-row"><div class="info-label">Company:</div><div class="info-value">{{company}}</div></div>
            <div class="info-row"><div class="info-label">Email:</div><div class="info-value">{{email}}</div></div>
            <div class="info-row"><div class="info-label">Phone:</div><div class="info-value">{{phone}}</div></div>
            <div class="info-row"><div class="info-label">Location:</div><div class="info-value">{{location}}</div></div>
            <div class="info-row"><div class="info-label">Service:</div><div class="info-value">{{service}}</div></div>
            <div class="comment-box">
                <strong>📌 Reminder Comment</strong>
                <p>{{reminderComment}}</p>
            </div>
            <div class="action-buttons">
                <a href="{{quoteLink}}" class="btn">📄 View Quote</a>
                <a href="mailto:{{customerEmail}}?subject=Follow-up on your quote" class="btn btn-light">✉️ Contact Customer</a>
            </div>
        </div>
        <div class="email-footer">
            <p><strong>Security Base Group</strong> — Professional Security Solutions</p>
            <p style="font-size: 11px; color:#8a99aa;">This is an automated reminder. Please do not reply directly to this email.</p>
        </div>
    </div>
</body>
</html>
`;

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
  populateTemplate,
  QUOTE_REMINDER_TEMPLATE,
};
