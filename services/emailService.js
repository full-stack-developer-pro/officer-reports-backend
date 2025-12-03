const brevo = require('@getbrevo/brevo');
const moment = require('moment-timezone');
const Officer = require('../models/officersModel');
const Site = require('../models/sitesModel');
const IncidentReport = require("../models/incidentReportModel");
const createNotification = require('./notificationService');
const axios = require('axios');

async function sendEmail(to, subject, htmlContent) {
  try {
    const payload = {
      sender: {
        name: "Security Base Group",
        email: process.env.BREVO_SENDER_EMAIL,
      },
      to: Array.isArray(to) ? to.map(email => ({ email })) : [{ email: to }],
      subject: subject,
      htmlContent: htmlContent,
    };

    const response = await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      payload,
      {
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("Email sent successfully:", response.data.messageId || response.data);
    return response.data;
  } catch (error) {
    console.error("Error sending email:", error.response?.data || error.message);
    throw error;
  }
}

async function sendOfficerLeftSiteEmail({ officerName, siteName, distance, allowedRadius, timestamp }) {
  try {
    const subject = `🚨 Officer Left Site Location - ${officerName}`;
    const formattedTime = moment(timestamp).tz("America/Los_Angeles").format("YYYY-MM-DD HH:mm:ss");

    const html = `
      <div style="font-family: Arial, sans-serif; padding: 15px; color: #333;">
        <h2 style="color: #d9534f;">Officer Not At Site</h2>
        <p><strong>Officer:</strong> ${officerName}</p>
        <p><strong>Site:</strong> ${siteName}</p>
        <p><strong>Distance from Site:</strong> ${distance.toFixed(1)} m</p>
        <p><strong>Allowed Radius:</strong> ${allowedRadius} m</p>
        <p><strong>Time:</strong> ${formattedTime}</p>
        <p>This alert was automatically generated when the officer was detected outside the assigned site.</p>
        <hr/>
        <p style="font-size: 12px; color: #888;">This is an automated message. The system detected the officer's location outside the site location.</p>
      </div>
    `;

    await createNotification({
      title: `Officer Left Site - ${officerName}`,
      message: `${officerName} left ${siteName}. Distance: ${distance.toFixed(1)}m (Allowed: ${allowedRadius}m)`,
      type: "officer_left_site"
    });

    await sendEmail(
      ['dar@securitybasegroup.com'],
      subject,
      html
    );
  } catch (error) {
    console.error("Email send failed:", error.message);
  }
}

// Send Site Visit Notification - 

const sendSiteVisitReminderEmail = async (site) => {
  try {
    const subject = `Reminder: Site visit overdue for ${site.siteName || "a site"}`;
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 15px;">
        <h3 style="color: #d9534f;">Site Visit Reminder</h3>
        <p>The following site has not been visited in the last 30 days:</p>
        <ul>
          <li><b>Site Name:</b> ${site.siteName || "N/A"}</li>
          <li><b>Last Visit:</b> ${site.lastSiteVisitDate?.toDateString() || "N/A"}</li>
        </ul>
        <p>Please schedule a visit soon.</p>
        <hr/>
        <p style="font-size: 12px; color: #888;">This is an automated reminder from Security Base Group.</p>
      </div>
    `;

    await sendEmail(
      ['dar@securitybasegroup.com'],
      subject,
      html
    );
  } catch (error) {
    console.error("Error sending site visit reminder email:", error.message);
  }
};

// Send Schedule update Notification to Officer

async function sendScheduleUpdateEmail(schedule, officerId, siteId, type = "update") {
  try {
    const officer = await Officer.findById(officerId);
    if (!officer || !officer.emailAddress) {
      return;
    }

    const site = await Site.findById(siteId);

    const siteName = site?.siteName || "Assigned Site";
    const subject =
      type === "slot"
        ? `Schedule Slot Updated for ${siteName}`
        : `Your Schedule Updated for ${siteName}`;

    // const fromDate = moment(schedule.from).format("MMM DD, YYYY");
    // const toDate = moment(schedule.to).format("MMM DD, YYYY");

    const slotPreview = schedule.dates.map((d) =>
      `<li><b>${moment.utc(d.date).format("dddd, MMM DD")}</b>: ${moment
        .utc(d.startDateTime)
        .format("hh:mm A")} - ${moment.utc(d.endDateTime).format("hh:mm A")}</li>`
    ).join("");

    const html = `
            <div style="font-family: Arial, sans-serif; color: #333; padding: 10px;">
                <h2 style="color: #2e6c80;">Hello ${officer.firstName || "Officer"},</h2>
                <p>Your schedule for the site <b>${siteName}</b> has been <b>updated</b>.</p>

                <p>Here are your upcoming shifts:</p>
                <ul>${slotPreview}</ul>

                <p style="margin-top: 20px;">Please review your updated schedule.</p>
                <p>Thank you,<br><b>Security Base Group</b></p>
            </div>
        `;

    await sendEmail(officer.emailAddress, subject, html);

  } catch (error) {
    console.error("Error sending schedule update email:", error.message);
  }
}

// Send Clock-In Notification

async function sendClockInEmail(userId, siteId, clockInTime) {
  try {
    const user = await Officer.findById(userId);
    const site = await Site.findById(siteId);

    if (!user || !site) return;

    const siteName = site?.siteName || "Assigned Site";
    const officerName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

    const subject = `Officer Clock-In Notification - ${officerName} at ${siteName}`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #2E7D32, #4CAF50); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">🕒 CLOCK-IN CONFIRMED</h1>
        </div>
        
        <div style="background: #f9f9f9; padding: 25px; border: 1px solid #e0e0e0; border-top: none;">
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="color: #2E7D32; margin-top: 0; border-bottom: 2px solid #4CAF50; padding-bottom: 10px;">
              Shift Details
            </h3>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555; width: 120px;">👮 OFFICER:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">${officerName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">🏢 SITE:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">${siteName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">⏰ CLOCK-IN TIME:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #2E7D32; font-size: 16px;">
                  ${clockInTime} (PST)
                </td>
              </tr>
            </table>
          </div>

          <div style="margin-top: 20px; padding: 15px; background: #E8F5E8; border-left: 4px solid #4CAF50; border-radius: 4px;">
            <p style="margin: 0; color: #2E7D32; font-weight: bold;">
               <strong>SHIFT STARTED</strong> - Officer has successfully clocked in and begun their duty.
            </p>
          </div>

          <hr style="margin: 25px 0; border: none; border-top: 2px dashed #ddd;">
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            This is an automated notification from <strong style="color: #2E7D32;">SECURITY BASE GROUP</strong><br>
            Monitoring System - Real-time Officer Tracking
          </p>
        </div>
      </div>
    `;

    const clockInTimeFormatted = moment(clockInTime)
      .tz("America/Los_Angeles")
      .format("hh:mm A");

    await createNotification({
      title: `Clock-In-By - ${officerName}`,
      message: `${officerName} clocked in at ${siteName}, in-time: ${clockInTimeFormatted}`,
      type: "clock_in",
      officerId: userId,
      siteId: siteId
    });

    await sendEmail(
      ['dar@securitybasegroup.com'],
      subject,
      html
    );
  } catch (err) {
    console.error("Error sending clock-in email:", err);
  }
}

// Send Clock-Out Notification

async function sendClockOutEmail(userId, siteId, clockOutTime, totalHours) {
  try {
    const user = await Officer.findById(userId);
    const site = await Site.findById(siteId);

    if (!user || !site) return;

    const siteName = site?.siteName || "Assigned Site";
    const officerName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

    const subject = `Officer Clock-Out Notification - ${officerName} from ${siteName}`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #D32F2F, #F44336); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">🕒 CLOCK-OUT COMPLETED</h1>
        </div>
        
        <div style="background: #f9f9f9; padding: 25px; border: 1px solid #e0e0e0; border-top: none;">
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="color: #D32F2F; margin-top: 0; border-bottom: 2px solid #F44336; padding-bottom: 10px;">
              Shift Summary
            </h3>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555; width: 120px;">👮 OFFICER:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">${officerName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">🏢 SITE:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">${siteName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">⏰ CLOCK-OUT TIME:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #D32F2F; font-size: 16px;">
                  ${clockOutTime} (PST)
                </td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">📊 TOTAL HOURS:</td>
                <td style="padding: 8px 0; font-weight: bold; color: #D32F2F; font-size: 16px;">
                  ${totalHours} hours
                </td>
              </tr>
            </table>
          </div>

          <div style="margin-top: 20px; padding: 15px; background: #FFEBEE; border-left: 4px solid #F44336; border-radius: 4px;">
            <p style="margin: 0; color: #D32F2F; font-weight: bold;">
               <strong>SHIFT COMPLETED</strong> - Officer has successfully clocked out and ended their duty.
            </p>
          </div>

          <hr style="margin: 25px 0; border: none; border-top: 2px dashed #ddd;">
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            This is an automated notification from <strong style="color: #D32F2F;">SECURITY BASE GROUP</strong><br>
            Monitoring System - Real-time Officer Tracking
          </p>
        </div>
      </div>
    `;

    const clockOutTimeFormatted = moment(clockOutTime)
      .tz("America/Los_Angeles")
      .format("hh:mm A");

    await createNotification({
      title: `Clock-Out-By - ${officerName}`,
      message: `${officerName} clocked out from ${siteName}. Total hours: ${totalHours}, out-time: ${clockOutTimeFormatted}`,
      type: "clock_out",
      officerId: userId,
      siteId: siteId
    });

    await sendEmail(
      ['dar@securitybasegroup.com'],
      subject,
      html
    );
  } catch (err) {
    console.error("Error sending clock-out email:", err);
  }
}

async function sendIncidentReportEmail(incidentReportId) {
  try {
    const incident = await IncidentReport.findById(incidentReportId)
      .populate('userId', 'firstName lastName')
      .populate('clientSiteId', 'siteName')
      .populate('incidentTypeId', 'typeName');

    if (!incident) {
      console.error("Incident report not found");
      return;
    }

    const officerName = incident.userId ?
      `${incident.userId.firstName || ''} ${incident.userId.lastName || ''}`.trim() :
      'Unknown Officer';

    const siteName = incident.clientSiteId?.siteName || 'Unknown Site';
    const incidentType = incident.incidentTypeId?.typeName || incident.afterTypeChange || incident.incidentOtherType || 'Unknown Type';

    const incidentDate = incident.incidentDate || new Date().toLocaleString();
    const reportNumber = incident.incidentReportNumber || 'N/A';

    const subject = `🚨 INCIDENT REPORT #${reportNumber} - ${incidentType} at ${siteName}`;

    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 700px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #B71C1C, #D32F2F); color: white; padding: 25px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 26px; font-weight: bold;">🚨 INCIDENT REPORT</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Urgent Notification - Requires Immediate Attention</p>
        </div>
        
        <div style="background: #f9f9f9; padding: 30px; border: 1px solid #e0e0e0; border-top: none;">
          <!-- Critical Information Card -->
          <div style="background: white; padding: 25px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-bottom: 20px; border-left: 4px solid #D32F2F;">
            <h3 style="color: #B71C1C; margin-top: 0; border-bottom: 2px solid #FF5252; padding-bottom: 12px;">
              📋 Critical Incident Details
            </h3>
            
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #555; width: 140px;">📄 REPORT #:</td>
                <td style="padding: 10px 0; font-weight: bold; color: #B71C1C; font-size: 16px;">${reportNumber}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #555;">🚨 INCIDENT TYPE:</td>
                <td style="padding: 10px 0; font-weight: bold; color: #B71C1C;">${incidentType}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #555;">👮 REPORTING OFFICER:</td>
                <td style="padding: 10px 0; font-weight: bold; color: #333;">${officerName}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #555;">🏢 SITE LOCATION:</td>
                <td style="padding: 10px 0; font-weight: bold; color: #333;">${siteName}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #555;">📅 INCIDENT DATE/TIME:</td>
                <td style="padding: 10px 0; font-weight: bold; color: #333;">${incidentDate}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; font-weight: bold; color: #555;">📍 LOCATION DETAILS:</td>
                <td style="padding: 10px 0; font-weight: bold; color: #333;">${incident.incidentLocation || 'Not specified'}</td>
              </tr>
            </table>
          </div>

          <!-- Incident Summary -->
          ${incident.incidentSummary ? `
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;">📝 INCIDENT SUMMARY</h4>
            <p style="color: #333; line-height: 1.6; background: #FFF9C4; padding: 15px; border-radius: 4px; border-left: 4px solid #FFD600;">
              ${incident.incidentSummary}
            </p>
          </div>
          ` : ''}

          <!-- Incident Details -->
          ${incident.incidentDetails ? `
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;">📖 DETAILED DESCRIPTION</h4>
            <p style="color: #333; line-height: 1.6;">
              ${incident.incidentDetails}
            </p>
          </div>
          ` : ''}

          <!-- Officer Actions -->
          ${incident.officerActions ? `
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;"> OFFICER ACTIONS TAKEN</h4>
            <p style="color: #333; line-height: 1.6;">
              ${incident.officerActions}
            </p>
          </div>
          ` : ''}

          <!-- Emergency Services Information -->
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;">🚓 EMERGENCY SERVICES INVOLVEMENT</h4>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555; width: 160px;">🚔 POLICE CALLED:</td>
                <td style="padding: 8px 0;">
                  <span style="font-weight: bold; color: ${incident.policeCalled ? '#B71C1C' : '#666'};">
                    ${incident.policeCalled ? 'YES' : 'NO'}
                  </span>
                </td>
              </tr>
              ${incident.policeCalled && incident.policeInfo ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">📋 POLICE INFO:</td>
                <td style="padding: 8px 0; color: #333;">${incident.policeInfo}</td>
              </tr>
              ` : ''}
              ${!incident.policeCalled && incident.whyPoliceNotCalled ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">❓ WHY NOT CALLED:</td>
                <td style="padding: 8px 0; color: #333;">${incident.whyPoliceNotCalled}</td>
              </tr>
              ` : ''}
              ${incident.ambulanceNumber ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">🚑 AMBULANCE #:</td>
                <td style="padding: 8px 0; color: #333;">${incident.ambulanceNumber}</td>
              </tr>
              ` : ''}
              ${incident.fireTruckNumber ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">🚒 FIRE TRUCK #:</td>
                <td style="padding: 8px 0; color: #333;">${incident.fireTruckNumber}</td>
              </tr>
              ` : ''}
            </table>
          </div>

          <!-- People Involved Sections -->
          <div style="display: flex; flex-wrap: wrap; gap: 15px; margin-bottom: 20px;">
            ${incident.victimName ? `
            <div style="flex: 1; min-width: 200px; background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h5 style="color: #B71C1C; margin-top: 0;">👤 VICTIM</h5>
              <p style="margin: 5px 0; font-weight: bold;">${incident.victimName}</p>
              ${incident.victimContactInfo ? `<p style="margin: 5px 0; font-size: 14px; color: #666;">${incident.victimContactInfo}</p>` : ''}
            </div>
            ` : ''}

            ${incident.suspectNames ? `
            <div style="flex: 1; min-width: 200px; background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h5 style="color: #B71C1C; margin-top: 0;">🚨 SUSPECT</h5>
              <p style="margin: 5px 0; font-weight: bold;">${incident.suspectNames}</p>
              ${incident.suspectContactInfo ? `<p style="margin: 5px 0; font-size: 14px; color: #666;">${incident.suspectContactInfo}</p>` : ''}
            </div>
            ` : ''}

            ${incident.witnessNames ? `
            <div style="flex: 1; min-width: 200px; background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h5 style="color: #B71C1C; margin-top: 0;">👀 WITNESS</h5>
              <p style="margin: 5px 0; font-weight: bold;">${incident.witnessNames}</p>
              ${incident.witnessContactInfo ? `<p style="margin: 5px 0; font-size: 14px; color: #666;">${incident.witnessContactInfo}</p>` : ''}
            </div>
            ` : ''}
          </div>

          <!-- Urgent Action Required -->
          <div style="margin-top: 25px; padding: 20px; background: #FFEBEE; border: 2px solid #D32F2F; border-radius: 8px;">
            <p style="margin: 0; color: #B71C1C; font-weight: bold; text-align: center; font-size: 16px;">
              ⚠️ <strong>URGENT ACTION REQUIRED</strong> - This incident report requires immediate review and follow-up.
            </p>
          </div>

          <hr style="margin: 30px 0; border: none; border-top: 2px dashed #ddd;">
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            This is an automated incident notification from <strong style="color: #B71C1C;">SECURITY BASE GROUP</strong><br>
            Incident Management System - Priority Alert
          </p>
        </div>
      </div>
    `;

    await createNotification({
      title: `Incident Report - ${incidentType}`,
      message: `New incident reported by ${officerName} at ${siteName}`,
      type: "incident_report",
      officerId: incident.userId?._id || incident.userId,
      siteId: incident.clientSiteId?._id || incident.clientSiteId
    });

    await sendEmail(
      ['dar@securitybasegroup.com'],
      subject,
      html
    );
  } catch (err) {
    console.error("Error sending incident report email:", err);
  }
}

async function sendVacationRequestNotification(adminEmail, vacationData) {
  try {
    const subject = `New Vacation Request`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #333;">New Vacation Request Submitted</h2>

        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #555;">Request Details:</h3>

          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Reason:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${vacationData.reason}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Employee Email:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${vacationData.emailAddress}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Phone:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${vacationData.phone || 'Not provided'}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Start Date:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(vacationData.startDate).toLocaleDateString()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">End Date:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(vacationData.endDate).toLocaleDateString()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Status:</td><td style="padding: 8px; border-bottom: 1px solid #ddd; color: #ff9800; font-weight: bold;">${vacationData.vacationRequestStatus || 'Pending'}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Submitted On:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(vacationData.createdAt).toLocaleString()}</td></tr>
          </table>
        </div>

        <p style="color: #666; font-size: 14px;">
          Please log into the system to review and approve/reject this request.
        </p>

        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; color: #888; font-size: 12px;">
          This is an automated notification from Security Base Group Vacation Management System.
        </div>
      </div>
    `;

    const result = await sendEmail(adminEmail, subject, htmlContent);

    await createNotification({
      title: 'New Vacation Request',
      message: `A new vacation request has been submitted.`,
      type: 'vacation_request',
      officerId: vacationData.userId
    });

    return result.success
      ? { success: true, message: 'Email sent successfully' }
      : { success: false, message: 'Failed to send email' };

  } catch (error) {
    console.error("Error in sending vacation email:", error);
    return { success: false, message: 'Error sending notification email' };
  }
}

module.exports = {
  sendEmail,
  sendOfficerLeftSiteEmail,
  sendSiteVisitReminderEmail,
  sendScheduleUpdateEmail,
  sendClockInEmail,
  sendClockOutEmail,
  sendIncidentReportEmail,
  sendVacationRequestNotification
};