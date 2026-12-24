const sendgridService = require("./sendgridService");
const moment = require("moment-timezone");
const Officer = require("../models/officersModel");
const Site = require("../models/sitesModel");
const IncidentReport = require("../models/incidentReportModel");
const axios = require("axios");
const NotificationService = require("./notificationService");
const UserToken = require("../models/fcmTokenModel");
const { createNotification } = require("./notificationService");
const { hourlyReportTemplate } = require("./emailTemplates");

async function sendEmail(to, subject, htmlContent, attachments = []) {
  try {
    await sendgridService.sendEmail({
      to,
      subject,
      html: htmlContent,
      attachments,
    });
    return true;
  } catch (error) {
    console.error(
      "Error sending email:",
      error.response?.data || error.message
    );
    throw error;
  }
}

async function sendOfficerLeftSiteEmail({
  officerName,
  siteName,
  distance,
  allowedRadius,
  timestamp,
}) {
  try {
    const subject = `🚨 Officer Left Site Location - ${officerName}`;
    const formattedTime = moment(timestamp)
      .tz("America/Los_Angeles")
      .format("YYYY-MM-DD HH:mm:ss");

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

    await sendEmail(["dar@securitybasegroup.com"], subject, html);
  } catch (error) {
    console.error("Email send failed:", error.message);
  }
}

const sendSiteVisitReminderEmail = async (site) => {
  try {
    const subject = `Reminder: Site visit overdue for ${site.siteName || "a site"
      }`;
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 15px;">
        <h3 style="color: #d9534f;">Site Visit Reminder</h3>
        <p>The following site has not been visited in the last 30 days:</p>
        <ul>
          <li><b>Site Name:</b> ${site.siteName || "N/A"}</li>
          <li><b>Last Visit:</b> ${site.lastSiteVisitDate?.toDateString() || "N/A"
      }</li>
        </ul>
        <p>Please schedule a visit soon.</p>
        <hr/>
        <p style="font-size: 12px; color: #888;">This is an automated reminder from Security Base Group.</p>
      </div>
    `;

    await sendEmail(["dar@securitybasegroup.com"], subject, html);
  } catch (error) {
    console.error("Error sending site visit reminder email:", error.message);
  }
};

async function sendScheduleUpdateEmail(
  schedule,
  officerId,
  siteId,
  type = "update"
) {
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

    const slotPreview = schedule.dates
      .map(
        (d) =>
          `<li><b>${moment.utc(d.date).format("dddd, MMM DD")}</b>: ${moment
            .utc(d.startDateTime)
            .format("hh:mm A")} - ${moment
              .utc(d.endDateTime)
              .format("hh:mm A")}</li>`
      )
      .join("");

    const html = `
            <div style="font-family: Arial, sans-serif; color: #333; padding: 10px;">
                <h2 style="color: #2e6c80;">Hello ${officer.firstName || "Officer"
      },</h2>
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

async function sendClockInEmail(userId, siteId, clockInTime) {
  try {
    const [user, site] = await Promise.all([
      Officer.findById(userId),
      Site.findById(siteId),
    ]);

    if (!user || !site) return;

    const siteName = site?.siteName || "Assigned Site";
    const officerName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

    const clockInTimeFormatted = moment(clockInTime)
      .tz("America/Los_Angeles")
      .format("hh:mm A");

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
    }).select("_id");

    if (adminUsers.length) {
      const adminIds = adminUsers.map((admin) => admin._id);

      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens.map((t) => t.fcmToken).filter(Boolean);

      if (tokensList.length) {
        const title = `Clock-In Alert: ${officerName}`;
        const body = `${officerName} clocked in at ${siteName} at ${clockInTimeFormatted}`;

        const dataPayload = {
          type: "clock_in",
          officerId: userId.toString(),
          siteId: siteId.toString(),
          clockInTime: clockInTime.toISOString(),
        };

        const link = "https://officer-apps.vercel.app/clock-in-out-records";

        await NotificationService.sendToTokens(
          tokensList,
          title,
          body,
          dataPayload,
          link
        );
      }
    }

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

    await createNotification({
      title: `Clock-In-By - ${officerName}`,
      message: `${officerName} clocked in at ${siteName}, in-time: ${clockInTimeFormatted}`,
      type: "clock_in",
      officerId: userId,
      siteId: siteId,
    });

    await sendEmail(["dar@securitybasegroup.com"], subject, html);
  } catch (err) {
    console.error("Error sending clock-in email:", err);
  }
}

async function sendClockOutEmail(userId, siteId, clockOutTime, totalHours) {
  try {
    const user = await Officer.findById(userId);
    const site = await Site.findById(siteId);

    if (!user || !site) return;

    const siteName = site?.siteName || "Assigned Site";
    const officerName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

    const clockOutTimeFormatted = moment(clockOutTime)
      .tz("America/Los_Angeles")
      .format("hh:mm A");

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
    }).select("_id");

    if (adminUsers.length) {
      const adminIds = adminUsers.map((admin) => admin._id);
      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });
      const tokensList = adminTokens
        .map((token) => token.fcmToken)
        .filter(Boolean);

      if (tokensList.length) {
        const title = `Clock-Out Alert: ${officerName}`;
        const body = `${officerName} clocked out from ${siteName} at ${clockOutTimeFormatted}. Total hours: ${totalHours}`;
        const dataPayload = {
          type: "clock_out",
          officerId: userId.toString(),
          siteId: siteId.toString(),
          clockOutTime: clockOutTime.toISOString(),
          totalHours: totalHours,
        };
        const link = "https://officer-apps.vercel.app/clock-in-out-records";
        await NotificationService.sendToTokens(
          tokensList,
          title,
          body,
          dataPayload,
          link
        );
      }
    }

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

    await createNotification({
      title: `Clock-Out-By - ${officerName}`,
      message: `${officerName} clocked out from ${siteName}. Total hours: ${totalHours}, out-time: ${clockOutTimeFormatted}`,
      type: "clock_out",
      officerId: userId,
      siteId: siteId,
    });

    await sendEmail(["dar@securitybasegroup.com"], subject, html);
  } catch (err) {
    console.error("Error sending clock-out email:", err);
  }
}

async function sendClockOutReminderToOfficer(userId, siteId, endDateTime) {
  try {
    const [user, site] = await Promise.all([
      Officer.findById(userId),
      Site.findById(siteId),
    ]);

    if (!user || !site || !user.emailAddress) return;

    const siteName = site?.siteName || "Assigned Site";
    const officerName = `${user.firstName || ""} ${user.lastName || ""}`.trim();

    const timezone = "America/Los_Angeles";

    const endTimeFormatted = moment
      .utc(endDateTime)
      .format("YYYY-MM-DD hh:mm A");

    const nowFormatted = moment().tz(timezone).format("YYYY-MM-DD hh:mm A");

    const subject = `Reminder: Please Clock Out - ${siteName}`;

    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        
        <div style="background: linear-gradient(135deg, #FF9800, #F57C00); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 22px;">⏳ CLOCK-OUT REMINDER</h1>
        </div>

        <div style="background: #f9f9f9; padding: 25px; border: 1px solid #e0e0e0; border-top: none;">
          
          <p style="font-size: 16px;">Hello <strong>${officerName}</strong>,</p>

          <p style="font-size: 15px;">
            Your shift at <strong>${siteName}</strong> has ended, but we noticed that you have not clocked out yet.
          </p>

          <div style="background: white; padding: 18px; border-radius: 8px; margin: 20px 0;">
            <table style="width: 100%;">
              <tr>
                <td style="padding: 6px 0; font-weight: bold;">🏢 Site:</td>
                <td>${siteName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold;">⏰ Shift End:</td>
                <td style="color: #F57C00; font-weight: bold;">
                  ${endTimeFormatted}
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; font-weight: bold;">🕒 Current Time:</td>
                <td>${nowFormatted}</td>
              </tr>
            </table>
          </div>

          <div style="padding: 15px; background: #FFF3E0; border-left: 4px solid #F57C00;">
            <strong>Action Required:</strong> Please clock out immediately to complete your shift.
          </div>

          <p style="margin-top: 25px;">
            If you have already clocked out, please ignore this message.
          </p>

          <hr style="margin: 25px 0; border: none; border-top: 1px dashed #ccc;" />

          <p style="font-size: 13px; color: #777; text-align: center;">
            This is an automated message from <strong>Security Base Group</strong>.
          </p>

        </div>
      </div>
    `;

    await sendEmail([user.emailAddress], subject, html);
  } catch (err) {
    console.error("Error sending clock-out reminder to officer:", err);
  }
}

async function sendIncidentReportEmail(incidentReportId) {
  try {
    const incident = await IncidentReport.findById(incidentReportId)
      .populate("userId", "firstName lastName")
      .populate("clientSiteId", "siteName")
      .populate("incidentTypeId", "typeName");

    if (!incident) {
      console.error("Incident report not found");
      return;
    }

    const officerName = incident.userId
      ? `${incident.userId.firstName || ""} ${incident.userId.lastName || ""
        }`.trim()
      : "Unknown Officer";

    const siteName = incident.clientSiteId?.siteName || "Unknown Site";
    const incidentType =
      incident.incidentTypeId?.typeName ||
      incident.afterTypeChange ||
      incident.incidentOtherType ||
      "Unknown Type";

    const incidentDate = incident.incidentDate || new Date().toLocaleString();
    const reportNumber = incident.incidentReportNumber || "N/A";

    const subject = `🚨 INCIDENT REPORT #${reportNumber} - ${incidentType} at ${siteName}`;

    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 700px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #B71C1C, #D32F2F); color: white; padding: 25px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 26px; font-weight: bold;">🚨 INCIDENT REPORT</h1>
          <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Urgent Notification - Requires Immediate Attention</p>
        </div>
        
        <div style="background: #f9f9f9; padding: 30px; border: 1px solid #e0e0e0; border-top: none;">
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
                <td style="padding: 10px 0; font-weight: bold; color: #333;">${incident.incidentLocation || "Not specified"
      }</td>
              </tr>
            </table>
          </div>
          ${incident.incidentSummary
        ? `
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;">📝 INCIDENT SUMMARY</h4>
            <p style="color: #333; line-height: 1.6; background: #FFF9C4; padding: 15px; border-radius: 4px; border-left: 4px solid #FFD600;">
              ${incident.incidentSummary}
            </p>
          </div>
          `
        : ""
      }

          <!-- Incident Details -->
          ${incident.incidentDetails
        ? `
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;">📖 DETAILED DESCRIPTION</h4>
            <p style="color: #333; line-height: 1.6;">
              ${incident.incidentDetails}
            </p>
          </div>
          `
        : ""
      }

          <!-- Officer Actions -->
          ${incident.officerActions
        ? `
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;"> OFFICER ACTIONS TAKEN</h4>
            <p style="color: #333; line-height: 1.6;">
              ${incident.officerActions}
            </p>
          </div>
          `
        : ""
      }

          <!-- Emergency Services Information -->
          <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <h4 style="color: #B71C1C; margin-top: 0;">🚓 EMERGENCY SERVICES INVOLVEMENT</h4>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555; width: 160px;">🚔 POLICE CALLED:</td>
                <td style="padding: 8px 0;">
                  <span style="font-weight: bold; color: ${incident.policeCalled ? "#B71C1C" : "#666"
      };">
                    ${incident.policeCalled ? "YES" : "NO"}
                  </span>
                </td>
              </tr>
              ${incident.policeCalled && incident.policeInfo
        ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">📋 POLICE INFO:</td>
                <td style="padding: 8px 0; color: #333;">${incident.policeInfo}</td>
              </tr>
              `
        : ""
      }
              ${!incident.policeCalled && incident.whyPoliceNotCalled
        ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">❓ WHY NOT CALLED:</td>
                <td style="padding: 8px 0; color: #333;">${incident.whyPoliceNotCalled}</td>
              </tr>
              `
        : ""
      }
              ${incident.ambulanceNumber
        ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">🚑 AMBULANCE #:</td>
                <td style="padding: 8px 0; color: #333;">${incident.ambulanceNumber}</td>
              </tr>
              `
        : ""
      }
              ${incident.fireTruckNumber
        ? `
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #555;">🚒 FIRE TRUCK #:</td>
                <td style="padding: 8px 0; color: #333;">${incident.fireTruckNumber}</td>
              </tr>
              `
        : ""
      }
            </table>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 15px; margin-bottom: 20px;">
            ${incident.victimName
        ? `
            <div style="flex: 1; min-width: 200px; background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h5 style="color: #B71C1C; margin-top: 0;">👤 VICTIM</h5>
              <p style="margin: 5px 0; font-weight: bold;">${incident.victimName
        }</p>
              ${incident.victimContactInfo
          ? `<p style="margin: 5px 0; font-size: 14px; color: #666;">${incident.victimContactInfo}</p>`
          : ""
        }
            </div>
            `
        : ""
      }

            ${incident.suspectNames
        ? `
            <div style="flex: 1; min-width: 200px; background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h5 style="color: #B71C1C; margin-top: 0;">🚨 SUSPECT</h5>
              <p style="margin: 5px 0; font-weight: bold;">${incident.suspectNames
        }</p>
              ${incident.suspectContactInfo
          ? `<p style="margin: 5px 0; font-size: 14px; color: #666;">${incident.suspectContactInfo}</p>`
          : ""
        }
            </div>
            `
        : ""
      }

            ${incident.witnessNames
        ? `
            <div style="flex: 1; min-width: 200px; background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <h5 style="color: #B71C1C; margin-top: 0;">👀 WITNESS</h5>
              <p style="margin: 5px 0; font-weight: bold;">${incident.witnessNames
        }</p>
              ${incident.witnessContactInfo
          ? `<p style="margin: 5px 0; font-size: 14px; color: #666;">${incident.witnessContactInfo}</p>`
          : ""
        }
            </div>
            `
        : ""
      }
          </div>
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

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
    }).select("_id");

    if (adminUsers.length) {
      const adminIds = adminUsers.map((admin) => admin._id);
      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens
        .map((token) => token.fcmToken)
        .filter(Boolean);

      if (tokensList.length) {
        const title = `🚨 Incident Report: ${incidentType}`;
        const body = `New incident reported by ${officerName} at ${siteName}. Report #${reportNumber}`;
        const dataPayload = {
          type: "incident_report",
          incidentId: incidentReportId.toString(),
          officerId:
            incident.userId?._id?.toString() || incident.userId?.toString(),
          siteId:
            incident.clientSiteId?._id?.toString() ||
            incident.clientSiteId?.toString(),
          reportNumber: reportNumber,
          incidentType: incidentType,
        };
        const link =
          "https://officer-apps.vercel.app/incident-reports?id=" +
          incidentReportId.toString();

        await NotificationService.sendToTokens(
          tokensList,
          title,
          body,
          dataPayload,
          link
        );
      }
    }

    await createNotification({
      title: `Incident Report - ${incidentType}`,
      message: `New incident reported by ${officerName} at ${siteName}`,
      type: "incident_report",
      officerId: incident.userId?._id || incident.userId,
      siteId: incident.clientSiteId?._id || incident.clientSiteId,
    });

    await sendEmail(["dar@securitybasegroup.com"], subject, html);
  } catch (err) {
    console.error("Error sending incident report email:", err);
  }
}

async function sendVacationRequestNotification(adminEmail, vacationData) {
  try {
    let employeeName = "An officer";
    if (vacationData.userId) {
      if (typeof vacationData.userId === "object" && (vacationData.userId.firstName || vacationData.userId.lastName)) {
        employeeName = `${vacationData.userId.firstName || ""} ${vacationData.userId.lastName || ""}`.trim();
      } else {
        const officer = await Officer.findById(vacationData.userId).select("firstName lastName");
        if (officer) {
          employeeName = `${officer.firstName || ""} ${officer.lastName || ""}`.trim();
        }
      }
    }

    const startDate = vacationData.startDate
      ? new Date(vacationData.startDate).toLocaleDateString()
      : "N/A";
    const endDate = vacationData.endDate
      ? new Date(vacationData.endDate).toLocaleDateString()
      : "N/A";

    const subject = `New Vacation Request`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #333;">New Vacation Request Submitted</h2>

        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #555;">Request Details:</h3>

          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Reason:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${vacationData.reason
      }</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Employee Email:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${vacationData.emailAddress
      }</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Phone:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${vacationData.phone || "Not provided"
      }</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Start Date:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(
        vacationData.startDate
      ).toLocaleDateString()}${vacationData.startTime ? ` (${vacationData.startTime})` : ""}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">End Date:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(
        vacationData.endDate
      ).toLocaleDateString()}${vacationData.endTime ? ` (${vacationData.endTime})` : ""}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Status:</td><td style="padding: 8px; border-bottom: 1px solid #ddd; color: #ff9800; font-weight: bold;">${vacationData.vacationRequestStatus || "Pending"
      }</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">Submitted On:</td><td style="padding: 8px; border-bottom: 1px solid #ddd;">${new Date(
        vacationData.createdAt
      ).toLocaleString()}</td></tr>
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

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
    }).select("_id");

    if (adminUsers.length) {
      const adminIds = adminUsers.map((admin) => admin._id);
      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens
        .map((token) => token.fcmToken)
        .filter(Boolean);

      if (tokensList.length) {
        const title = `📋 Vacation Request - ${employeeName}`;
        const body = `New vacation request from ${startDate} to ${endDate}. Reason: ${vacationData.reason}`;

        const dataPayload = {
          type: "vacation_request",
          officerId: vacationData.userId?.toString(),
          reason: vacationData.reason,
          startDate: vacationData.startDate ? new Date(vacationData.startDate).toISOString() : null,
          endDate: vacationData.endDate ? new Date(vacationData.endDate).toISOString() : null,
          employeeEmail: vacationData.emailAddress,
        };

        const link =
          " https://officer-apps.vercel.app/officers/vacation-request?id=" +
          vacationData._id.toString();

        await NotificationService.sendToTokens(
          tokensList,
          title,
          body,
          dataPayload,
          link
        );
      }
    }

    await createNotification({
      title: "New Vacation Request",
      message: `A new vacation request has been submitted by ${employeeName} from ${startDate} to ${endDate}.`,
      type: "vacation_request",
      officerId: vacationData.userId,
    });

    return result.success
      ? { success: true, message: "Email sent successfully" }
      : { success: false, message: "Failed to send email" };
  } catch (error) {
    console.error("Error in sending vacation email:", error);
    return { success: false, message: "Error sending notification email" };
  }
}

async function sendApplicationConfirmationEmail(applicantEmail, applicantName) {
  try {
    const subject = `Application Received - Security Base Group`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1976D2; color: white; padding: 25px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 26px;">Application Received</h1>
        </div>
        
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none;">
          <h2 style="color: #1976D2; margin-top: 0;">Hello ${applicantName},</h2>
          
          <p style="font-size: 16px; line-height: 1.6;">
            Thank you for applying to join the <strong>Security Base Group</strong> team. We have successfully received your job application.
          </p>

          <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #1976D2;">
            <h3 style="color: #1976D2; margin-top: 0;">What happens next?</h3>
            <ul style="color: #555; line-height: 1.8;">
              <li>Our team will review your application within 2-3 business days.</li>
              <li>If your qualifications match our requirements, we'll contact you for an interview.</li>
              <li>Please keep your phone accessible for scheduling calls.</li>
            </ul>
          </div>

          <div style="background: #E3F2FD; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #1565C0;">
              <strong>Questions?</strong> Reply to this email or contact us at <a href="mailto:hr@securitybasegroup.com" style="color: #1976D2;">hr@securitybasegroup.com</a>
            </p>
          </div>

          <hr style="margin: 25px 0; border: none; border-top: 1px solid #ddd;">
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            This is an automated message from <strong style="color: #1976D2;">Security Base Group</strong><br>
            Your application is important to us.
          </p>
        </div>
      </div>
    `;

    await sendEmail(applicantEmail, subject, html);
    return { success: true };
  } catch (error) {
    console.error(
      "Error sending application confirmation email:",
      error.message
    );
    return { success: false, error: error.message };
  }
}

async function sendNewApplicationNotificationEmail(applicationData) {
  try {
    const adminEmail = [
      "careers@securitybasegroup.com",
      "gurleenkaur58881@gmail.com",
    ];
    const applicantName = `${applicationData.firstName} ${applicationData.lastName}`;
    const subject = `New Job Application - ${applicantName}`;

    const docLinks = [];
    if (applicationData.photo)
      docLinks.push(
        `<li><a href="${applicationData.photo}" target="_blank" style="color: #1976D2; text-decoration: none;">Photo</a></li>`
      );
    if (applicationData.guardCardDocument)
      docLinks.push(
        `<li><a href="${applicationData.guardCardDocument}" target="_blank" style="color: #1976D2; text-decoration: none;">Guard Card</a></li>`
      );
    if (applicationData.driverLicenseDocument)
      docLinks.push(
        `<li><a href="${applicationData.driverLicenseDocument}" target="_blank" style="color: #1976D2; text-decoration: none;">Driver License</a></li>`
      );

    let employmentHtml = "";
    if (
      applicationData.previousEmployment &&
      applicationData.previousEmployment.length > 0
    ) {
      employmentHtml = applicationData.previousEmployment
        .map(
          (emp) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${emp.jobTitle || "N/A"
            }</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${emp.companyName || "N/A"
            }</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${emp.startDate ? new Date(emp.startDate).toLocaleDateString() : "N/A"
            } - ${emp.endDate ? new Date(emp.endDate).toLocaleDateString() : "Present"
            }</td>
        </tr>
      `
        )
        .join("");
    }

    let referencesHtml = "";
    if (applicationData.references && applicationData.references.length > 0) {
      referencesHtml = applicationData.references
        .map(
          (ref) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${ref.name || "N/A"
            }</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ref.title || "N/A"
            } at ${ref.company || "N/A"}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ref.phone || "N/A"
            }</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${ref.email || "N/A"
            }</td>
        </tr>
      `
        )
        .join("");
    }

    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 800px; margin: 0 auto;">
        <div style="background-color: #1976D2; color: white; padding: 25px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 26px;">New Job Application</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">Applicant: ${applicantName}</p>
        </div>

        <div style="background: #ffffff; padding: 25px; border: 1px solid #e0e0e0; border-top: none;">

          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Personal Information</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 150px; border-bottom: 1px solid #f0f0f0;">Name:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.firstName
      } ${applicationData.middleName || ""} ${applicationData.lastName
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Email:</td><td style="border-bottom: 1px solid #f0f0f0;"><a href="mailto:${applicationData.email
      }" style="color: #1976D2; text-decoration: none;">${applicationData.email
      }</a></td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Phone:</td><td style="border-bottom: 1px solid #f0f0f0;"><a href="tel:${applicationData.phone
      }" style="color: #1976D2; text-decoration: none;">${applicationData.phone
      }</a></td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Date of Birth:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.dateOfBirth
        ? new Date(applicationData.dateOfBirth).toLocaleDateString()
        : "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">SSN (Last 4):</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.ssn || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Address:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.address || ""
      }, ${applicationData.city || ""}, ${applicationData.state || ""
      } ${applicationData.zipCode || ""}</td></tr>
            </table>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Emergency Contact</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 150px; border-bottom: 1px solid #f0f0f0;">Name:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.emergencyContact || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Phone:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.emergencyPhone || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Relationship:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.emergencyContactRelationship || "N/A"
      }</td></tr>
            </table>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Licenses & Certifications</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 180px; border-bottom: 1px solid #f0f0f0;">Armed Status:</td><td style="text-transform: capitalize; border-bottom: 1px solid #f0f0f0;">${applicationData.armedStatus || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Guard Card #:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.licenseNumber || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">License Expiry:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.licenseExpiry
        ? new Date(applicationData.licenseExpiry).toLocaleDateString()
        : "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">License State:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.licenseState || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Firearms License:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.firearmsLicense?.hasLicense
        ? "Yes - #" + applicationData.firearmsLicense.licenseNumber
        : "No"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">First Aid Cert:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.firstAidCertification?.hasCertification
        ? "Yes"
        : "No"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">CPR Cert:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.cprCertification?.hasCertification
        ? "Yes"
        : "No"
      }</td></tr>
            </table>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Education & Military</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 180px; border-bottom: 1px solid #f0f0f0;">High School:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.highSchoolDiploma ? "Yes" : "No"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Military Service:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.militaryService?.served
        ? "Yes - " +
        applicationData.militaryService.branch +
        " (" +
        applicationData.militaryService.rank +
        ")"
        : "No"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Security Clearance:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.previousSecurityClearance || "None"
      }</td></tr>
            </table>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Background Information</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 200px; border-bottom: 1px solid #f0f0f0;">Criminal History:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.hasCriminalHistory ? "Yes - See Details" : "No"
      }</td></tr>
              ${applicationData.hasCriminalHistory
        ? `<tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Details:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.criminalHistoryDetails || "N/A"
        }</td></tr>`
        : ""
      }
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Fingerprinting Done:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.fingerprintingCompleted ? "Yes" : "No"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Background Check Auth:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.backgroundCheckAuthorized ? "Yes" : "No"
      }</td></tr>
            </table>
          </div>

          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Availability</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 180px; border-bottom: 1px solid #f0f0f0;">Hours/Week:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.availability?.hoursPerWeek || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Preferred Shifts:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.availability?.preferredShifts?.join(", ") ||
      "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Available Days:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.availability?.availableDays?.join(", ") || "N/A"
      }</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f0f0f0;">Can Start:</td><td style="border-bottom: 1px solid #f0f0f0;">${applicationData.availability?.startDate
        ? new Date(
          applicationData.availability.startDate
        ).toLocaleDateString()
        : "Immediately"
      }</td></tr>
            </table>
          </div>

          ${employmentHtml
        ? `
          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Employment History</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="background: #f5f5f5;">
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Job Title</th>
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Company</th>
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Duration</th>
              </tr>
              ${employmentHtml}
            </table>
          </div>
          `
        : ""
      }

          <!-- References -->
          ${referencesHtml
        ? `
          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">References</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="background: #f5f5f5;">
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Name</th>
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Position</th>
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Phone</th>
                <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Email</th>
              </tr>
              ${referencesHtml}
            </table>
          </div>
          `
        : ""
      }

          <!-- Documents -->
          ${docLinks.length > 0
        ? `
          <div style="margin-bottom: 25px;">
            <h3 style="color: #1976D2; margin-top: 0; border-bottom: 2px solid #e0e0e0; padding-bottom: 10px;">Attached Documents</h3>
            <ul style="list-style: none; padding: 0; margin: 0;">
              ${docLinks.join("")}
            </ul>
          </div>
          `
        : ""
      }

          <hr style="margin: 25px 0; border: none; border-top: 1px solid #ddd;">
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            Application received on ${new Date().toLocaleString()}<br>
            <strong style="color: #1976D2;">Security Base Group</strong> - HR Notification System
          </p>
        </div>
      </div>
    `;

    await sendEmail(adminEmail, subject, html);
    return { success: true };
  } catch (error) {
    console.error(
      "Error sending new application notification email:",
      error.message
    );
    return { success: false, error: error.message };
  }
}

async function sendApplicationStatusChangeEmail(
  applicantEmail,
  applicantName,
  newStatus,
  statusNote
) {
  try {
    const statusMessages = {
      approved: {
        title: "Congratulations! Your Application Has Been Approved",
        color: "#28a745",
        message:
          "We are pleased to inform you that your application to join the Security Base Group team has been <strong>approved</strong>.",
        nextSteps:
          "Our HR team will contact you shortly with further instructions regarding onboarding and training schedules.",
      },
      rejected: {
        title: "Application Status Update",
        color: "#dc3545",
        message:
          "After careful review, we regret to inform you that your application has not been approved at this time.",
        nextSteps:
          "You are welcome to reapply in the future. If you have any questions, please contact our HR department.",
      },
      pending: {
        title: "Your Application Is Under Review",
        color: "#ffc107",
        message:
          "Your application is currently <strong>under review</strong> by our team.",
        nextSteps:
          "We will notify you once a decision has been made. Thank you for your patience.",
      },
    };

    const statusInfo = statusMessages[newStatus] || statusMessages.pending;
    const subject = `Application Status Update - Security Base Group`;

    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1976D2; color: white; padding: 25px; text-align: center; border-radius: 8px 8px 0 0;">
          <h1 style="margin: 0; font-size: 24px;">Application Status Update</h1>
        </div>
        
        <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none;">
          <h2 style="color: ${statusInfo.color}; margin-top: 0;">${statusInfo.title
      }</h2>
          
          <p style="font-size: 16px; line-height: 1.6;">
            Dear <strong>${applicantName}</strong>,
          </p>
          
          <p style="font-size: 16px; line-height: 1.6;">
            ${statusInfo.message}
          </p>
          
          <div style="background-color: #f8f9fa; border-left: 4px solid ${statusInfo.color
      }; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; font-size: 16px;">
              <strong>Current Status:</strong> 
              <span style="color: ${statusInfo.color
      }; text-transform: uppercase; font-weight: bold;">
                ${newStatus}
              </span>
            </p>
          </div>
          
          ${statusNote
        ? `
          <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px;">
              <strong>Note from HR:</strong> ${statusNote}
            </p>
          </div>
          `
        : ""
      }
          
          <p style="font-size: 16px; line-height: 1.6;">
            <strong>Next Steps:</strong> ${statusInfo.nextSteps}
          </p>
          
          <hr style="margin: 25px 0; border: none; border-top: 1px solid #ddd;">
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            If you have any questions, please contact us at<br>
            <a href="mailto:hr@securitybasegroup.com" style="color: #1976D2;">hr@securitybasegroup.com</a>
          </p>
          
          <p style="text-align: center; color: #666; font-size: 12px; margin-top: 20px;">
            <strong style="color: #1976D2;">Security Base Group</strong><br>
            Professional Security Services
          </p>
        </div>
      </div>
    `;

    await sendEmail(applicantEmail, subject, html);
    console.log(
      `Application status change email sent to ${applicantEmail} - Status: ${newStatus}`
    );
    return { success: true };
  } catch (error) {
    console.error(
      "Error sending application status change email:",
      error.message
    );
    return { success: false, error: error.message };
  }
}

async function sendBreakNotification(breakList, nowPT) {
  try {
    const subject = `⚠️ Break Not Taken Alert - ${breakList.length} Officer${breakList.length > 1 ? "s" : ""
      }`;

    const rows = breakList
      .map(
        (item) => `
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(
          item.officerName
        )}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(
          item.phoneNumber
        )}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(
          item.siteName
        )}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(item.shiftEnd).toISOString()}</td>
        </tr>`
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0;">
        <div style="max-width: 800px; margin: 0 auto; padding: 20px;">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; color: white; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">⚠️ Break Not Taken Alert</h1>
            <p style="margin: 10px 0 0; opacity: 0.9;">Immediate Action Required</p>
          </div>
          
          <!-- Content -->
          <div style="background: #fff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
            
            <!-- Time Information -->
            <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 25px;">
              <p style="margin: 0;"><strong>📅 Report Generated:</strong> ${nowPT.format(
      "dddd, MMMM D, YYYY"
    )}</p>
              <p style="margin: 5px 0 0;"><strong>⏰ Current Time:</strong> ${nowPT.format(
      "h:mm A"
    )} (Pacific Time)</p>
            </div>
            
            <!-- Summary -->
            <div style="margin-bottom: 25px;">
              <h3 style="color: #f0ad4e; margin: 0 0 10px;">Summary</h3>
              <p style="margin: 0;">The following <strong>${breakList.length
      }</strong> officer${breakList.length > 1 ? "s have" : " has"
      } not taken their required break within the scheduled window:</p>
            </div>
            
            <!-- Officers Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px;">
              <thead>
                <tr style="background: #f8f9fa; border-bottom: 2px solid #dee2e6;">
                  <th style="padding: 12px; text-align: left; font-weight: 600;">Officer Name</th>
                  <th style="padding: 12px; text-align: left; font-weight: 600;">Phone Number</th>
                  <th style="padding: 12px; text-align: left; font-weight: 600;">Site</th>
                  <th style="padding: 12px; text-align: left; font-weight: 600;">Shift End</th>
                </tr>
              </thead>
              <tbody>
                ${rows ||
      '<tr><td colspan="4" style="padding: 20px; text-align: center;">No data available</td></tr>'
      }
              </tbody>
            </table>
            
            <!-- Action Required Box -->
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin-bottom: 25px; border-radius: 4px;">
              <strong style="color: #856404;">⚠️ Action Required:</strong>
              <p style="margin: 5px 0 0; color: #856404;">These officers must take their break immediately. Please contact them and ensure compliance with break policies.</p>
            </div>
            
            <!-- Action Buttons -->
            <div style="text-align: center; margin-top: 30px;">
              <a href="https://officer-apps.vercel.app/clock-in-out-records" 
                 style="display: inline-block; background: #007bff; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; margin: 0 10px 10px 0; font-weight: 600;">
                📊 View All Records
              </a>
              <a href="mailto:${breakList
        .map((b) => b.email)
        .filter((e) => e)
        .join(",")}" 
                 style="display: inline-block; background: #6c757d; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; font-weight: 600;">
                📧 Contact Officers
              </a>
            </div>
            
            <!-- Footer -->
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 12px; color: #6c757d; text-align: center;">
              <p>This is an automated notification from the Officer Management System.</p>
              <p>Please do not reply to this email.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
      isActive: true,
    }).select("_id");

    if (adminUsers.length && breakList.length) {
      const adminIds = adminUsers.map((admin) => admin._id);
      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens
        .map((token) => token.fcmToken)
        .filter(Boolean);

      if (tokensList.length) {
        for (const item of breakList) {
          const title = `⚠️ Break Not Taken - ${item.officerName}`;
          const body = `${item.officerName} has not taken a break at ${item.siteName
            }. Shift ends at ${moment(item.shiftEnd).format(
              "MM/DD/YYYY hh:mm A"
            )}.`;

          const dataPayload = {
            type: "break_alert",
            officerId: item.officerId?.toString(),
            siteId: item.siteId?.toString(),
            officerName: item.officerName,
            siteName: item.siteName,
            shiftEndTime: moment(item.shiftEnd).format("MM/DD/YYYY hh:mm A"),
            timestamp: moment().format("MM/DD/YYYY hh:mm A"),
          };

          const link = "https://officer-apps.vercel.app/dashboard";

          await NotificationService.sendToTokens(
            tokensList,
            title,
            body,
            dataPayload,
            link
          ).catch((err) =>
            console.error(
              `Push notification failed for ${item.officerName}:`,
              err
            )
          );

          await createNotification({
            title: `Break Not Taken - ${item.officerName}`,
            message: `${item.officerName} has not taken a break at ${item.siteName
              }. Shift ends at ${new Date(item.shiftEnd).toISOString()}.`,
            type: "break_alert",
            officerId: item.officerId,
            siteId: item.siteId,
          }).catch((err) =>
            console.error(
              `Failed to create notification record for ${item.officerName}:`,
              err
            )
          );
        }
      }
    }

    await sendEmail(["gurleenkaur58881@gmail.com"], subject, html);
  } catch (err) {
    console.error(err);
    throw err;
  }
}

async function sendClockOutMissedNotification(clockOutList, nowPT) {
  try {
    const subject = `🚨 Missed Clock-Out Alert - ${clockOutList.length} Officer${clockOutList.length > 1 ? "s" : ""
      }`;

    const rows = clockOutList
      .map(
        (item) => `
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(
          item.officerName
        )}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(
          item.phoneNumber
        )}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${escapeHtml(
          item.siteName
        )}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(item.shiftEnd).toISOString()}</td>
        </tr>`
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          @media only screen and (max-width: 600px) {
            .container { width: 100% !important; padding: 10px !important; }
            table { font-size: 12px !important; }
            td, th { padding: 6px !important; }
            .button { display: block !important; width: 100% !important; margin-bottom: 10px !important; }
          }
        </style>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f5f5f5;">
        <div style="max-width: 800px; margin: 20px auto; padding: 0; background: #ffffff; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #d9534f 0%, #c9302c 100%); padding: 30px; border-radius: 12px 12px 0 0; color: white; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">🚨 Missed Clock-Out Alert</h1>
            <p style="margin: 10px 0 0; opacity: 0.95; font-size: 16px;">Immediate Action Required - Unauthorized Overtime</p>
          </div>
          
          <!-- Content -->
          <div style="padding: 30px;">
            
            <!-- Time Information -->
            <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 25px; border-left: 4px solid #d9534f;">
              <p style="margin: 0;"><strong>📅 Report Generated:</strong> ${nowPT.format(
      "dddd, MMMM D, YYYY"
    )}</p>
              <p style="margin: 5px 0 0;"><strong>⏰ Current Time:</strong> ${nowPT.format(
      "h:mm A"
    )} (Pacific Time)</p>
              <p style="margin: 5px 0 0;"><strong>⚠️ Alert Type:</strong> Missed Clock-Out (20-25 minutes past shift end)</p>
            </div>
            
            <!-- Summary Box -->
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin-bottom: 25px; border-radius: 8px;">
              <strong style="color: #856404; font-size: 16px;">📊 Summary</strong>
              <p style="margin: 8px 0 0; color: #856404;">
                <strong>${clockOutList.length}</strong> officer${clockOutList.length > 1 ? "s have" : " has"} 
                not clocked out after their scheduled shift end time. This may result in unauthorized overtime.
              </p>
            </div>
            
            <!-- Officers Table -->
            <div style="margin-bottom: 25px;">
              <h3 style="color: #d9534f; margin: 0 0 15px;">Officers Requiring Action</h3>
              <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <thead>
                    <tr style="background: #d9534f; color: white;">
                      <th style="padding: 12px; text-align: left; font-weight: 600;">Officer Name</th>
                      <th style="padding: 12px; text-align: left; font-weight: 600;">Phone Number</th>
                      <th style="padding: 12px; text-align: left; font-weight: 600;">Site</th>
                      <th style="padding: 12px; text-align: left; font-weight: 600;">Shift Ended At</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows || '<tr><td colspan="4" style="padding: 20px; text-align: center;">No data available</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>
            
            <!-- Critical Action Box -->
            <div style="background: #f8d7da; border-left: 4px solid #d9534f; padding: 18px; margin-bottom: 25px; border-radius: 8px;">
              <strong style="color: #721c24; font-size: 16px;">⚡ CRITICAL ACTION REQUIRED:</strong>
              <ul style="margin: 10px 0 0 20px; color: #721c24;">
                <li>These officers are still marked as "clocked in" past their shift end time</li>
                <li>Contact each officer immediately to verify their status</li>
                <li>Have them clock out or manually adjust their time if necessary</li>
                <li>Unauthorized overtime may affect payroll and compliance</li>
              </ul>
            </div>
            
            <!-- Action Buttons -->
            <div style="text-align: center; margin: 30px 0 20px;">
              <a href="https://officer-apps.vercel.app/clock-in-out-records" 
                 class="button" style="display: inline-block; background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 0 10px 10px 0; font-weight: 600;">
                📊 View Clock Records
              </a>
              <a href="https://officer-apps.vercel.app/clock-in-out-records" 
                 class="button" style="display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600;">
                👥 Manage Attendance
              </a>
            </div>
            
            <!-- Footer -->
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; font-size: 12px; color: #6c757d; text-align: center;">
              <p>This is an automated alert from the Officer Management System.</p>
              <p>Please take immediate action to resolve these missed clock-outs.<br>Do not reply to this email.</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
🚨 MISSED CLOCK-OUT ALERT - URGENT
==================================

Report Generated: ${nowPT.format("dddd, MMMM D, YYYY")}
Current Time: ${nowPT.format("h:mm A")} (Pacific Time)
Alert Type: Missed Clock-Out (20-25 minutes past shift end)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${clockOutList.length} officer(s) have not clocked out after their scheduled shift end time.
This may result in unauthorized overtime and payroll issues.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OFFICERS REQUIRING ACTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${clockOutList.map((item, i) => `
${i + 1}. ${item.officerName}
   Phone: ${item.phoneNumber}
   Site: ${item.siteName}
   Shift Ended At: ${moment(item.shiftEnd).format("MM/DD/YYYY hh:mm A")}
`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL ACTION REQUIRED
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ These officers are still marked as "clocked in" past their shift end time
✓ Contact each officer immediately to verify their status
✓ Have them clock out or manually adjust their time if necessary
✓ Unauthorized overtime may affect payroll and compliance

View Records: https://officer-apps.vercel.app/clock-in-out-records
Manage Attendance: https://officer-apps.vercel.app/clock-in-out-records

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
This is an automated alert from the Officer Management System.
Please take immediate action to resolve these missed clock-outs.
Do not reply to this email.
`;

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
      isActive: true
    }).select("_id");

    if (adminUsers.length && clockOutList.length) {
      const adminIds = adminUsers.map((admin) => admin._id);
      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens
        .map((token) => token.fcmToken)
        .filter(Boolean);

      if (tokensList.length) {
        for (const item of clockOutList) {
          const title = `🚨 Missed Clock-Out - ${item.officerName}`;
          const body = `${item.officerName} hasn't clocked out at ${item.siteName}. Shift ended at ${moment(item.shiftEnd).format("MM/DD/YYYY hh:mm A")}.`;

          const dataPayload = {
            type: "clockout_missed",
            officerId: item.officerId?.toString(),
            siteId: item.siteId?.toString(),
            officerName: item.officerName,
            siteName: item.siteName,
            shiftEndTime: moment(item.shiftEnd).format("MM/DD/YYYY hh:mm A"),
          };

          const link = "https://officer-apps.vercel.app/clock-in-out-records";

          await NotificationService.sendToTokens(
            tokensList,
            title,
            body,
            dataPayload,
            link
          ).catch(err => console.error(`Push notification failed for ${item.officerName}:`, err));

          await createNotification({
            title: `Missed Clock-Out - ${item.officerName}`,
            message: `${item.officerName} has not clocked out at ${item.siteName}. Shift ended at ${moment(item.shiftEnd).format("MM/DD/YYYY hh:mm A")}.`,
            type: "clockout_missed",
            officerId: item.officerId,
            siteId: item.siteId,
          }).catch(err => console.error(`Failed to create notification record for ${item.officerName}:`, err));
        }

        if (clockOutList.length > 1) {
          const summaryTitle = `⚠️ ${clockOutList.length} Missed Clock-Outs`;
          const summaryBody = `${clockOutList.length} officers haven't clocked out. Check dashboard immediately.`;

          await NotificationService.sendToTokens(
            tokensList,
            summaryTitle,
            summaryBody,
            {
              type: "clockout_missed_summary",
              count: clockOutList.length,
              officers: clockOutList.map(c => ({ name: c.officerName, site: c.siteName })),
              timestamp: new Date().toISOString(),
              priority: "high"
            },
            "https://officer-apps.vercel.app/clock-in-out-records"
          ).catch(err => console.error("Summary push notification failed:", err));
        }
      }
    }

    await sendEmail(["gurleenkaur58881@gmail.com"], subject, html, text);

  } catch (err) {
    console.error(err);
    throw err;
  }
}

function escapeHtml(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function sendHourlyReportEmail({
  clientSiteId,
  officerId,
  officerName,
  siteName,
  notes,
  attachments,
  timestamp,
}) {
  try {
    const emailData = await hourlyReportTemplate({
      clientSiteId,
      officerName,
      siteName,
      notes,
      attachments,
      timestamp,
    });

    if (emailData.to?.length) {
      await sendEmail(emailData.to, emailData.subject, emailData.html, emailData.attachments || []);
    }

    const adminUsers = await Officer.find({
      role: { $in: ["admin", "superadmin"] },
    }).select("_id");

    if (adminUsers.length) {
      const adminIds = adminUsers.map((admin) => admin._id);
      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens.map((token) => token.fcmToken).filter(Boolean);

      if (tokensList.length) {
        const title = `📝 New Hourly Report - ${officerName}`;
        const body = `New hourly report submitted by ${officerName} at ${siteName}`;

        const dataPayload = {
          type: "hourly_report",
          officerName: officerName,
          siteName: siteName,
          notes: notes || "",
          timestamp: timestamp.toISOString(),
          clientSiteId: clientSiteId.toString(),
          officerId: officerId.toString(),
        };

        const link = `https://officer-apps.vercel.app/hourly-reports/${clientSiteId}/${officerId}`;

        await NotificationService.sendToTokens(
          tokensList,
          title,
          body,
          dataPayload,
          link
        );
      }
    }

    await createNotification({
      title: `New Hourly Report - ${officerName}`,
      message: `Hourly report submitted by ${officerName} at ${siteName}`,
      type: "hourly_report",
      siteId: clientSiteId,
      officerId: officerId,
    });

    //await sendEmail(["gurleenkaur58881@gmail.com"], subject, html);
  } catch (error) {
    console.error("Hourly Report Email failed:", error.message);
  }
}

async function sendDisciplinaryEmail(record) {
  try {
    const subject = `⚠️ Employee Signature Pending - Disciplinary Action`;

    const html = `
      <div style="font-family: Arial; max-width: 600px; margin: auto;">
        
        <h2 style="color:#d9534f;">Pending Employee Signature</h2>

        <p>The following disciplinary action has not been signed within 24 hours:</p>

        <div style="background:#f8f9fa; padding:15px; border-left:4px solid #d9534f;">
          <p><strong>Employee:</strong> ${record.employeeName}</p>
          <p><strong>Position:</strong> ${record.position}</p>
          <p><strong>Supervisor:</strong> ${record.supervisorName}</p>
          <p><strong>Incident Date:</strong> ${moment(record.incidentDate).format("MMMM D, YYYY")}</p>
          <p><strong>Created At:</strong> ${moment(record.createdAt).format("MMMM D, YYYY h:mm A")}</p>
        </div>

        <div style="margin-top:20px; padding:15px; background:#f8d7da;">
          <strong>Action Required:</strong> Please ensure the employee signs the disciplinary action immediately.
        </div>

        <div style="margin-top:20px;">
          <a href="https://officer-apps.vercel.app/officers/disciplinary-action"
             style="background:#007bff; color:#fff; padding:10px 15px; text-decoration:none; border-radius:5px;">
             View Records
          </a>
        </div>

      </div>
    `;

    await sendEmail(
      ["gurleenkaur58881@gmail.com"],
      subject,
      html
    );

  } catch (err) {
    console.error("disciplinary email error:", err);
  }
}

const getQuoteRequestTemplate = (formData) => {
  const {
    name,
    phoneNumber,
    company,
    email,
    location,
    selectService,
    guardNeeds,
    startDate,
    endDate,
    startTime,
    endTime,
  } = formData;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Quote Request</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background-color: #f4f4f4;
          margin: 0;
          padding: 20px;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          background-color: #ffffff;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }
        .header {
          background-color: #1a3e6f;
          color: white;
          padding: 20px;
          text-align: center;
        }
        .content {
          padding: 20px;
        }
        .field {
          margin-bottom: 15px;
          border-bottom: 1px solid #eee;
          padding-bottom: 10px;
        }
        .label {
          font-weight: bold;
          color: #333;
          display: block;
          margin-bottom: 5px;
        }
        .value {
          color: #555;
        }
        .footer {
          background-color: #f4f4f4;
          padding: 15px;
          text-align: center;
          font-size: 12px;
          color: #777;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>New Quote Request</h2>
        </div>
        <div class="content">
          <div class="field">
            <span class="label">Name:</span>
            <span class="value">${escapeHtml(name)}</span>
          </div>
          <div class="field">
            <span class="label">Phone Number:</span>
            <span class="value">${escapeHtml(phoneNumber)}</span>
          </div>
          <div class="field">
            <span class="label">Company:</span>
            <span class="value">${escapeHtml(company || 'Not provided')}</span>
          </div>
          <div class="field">
            <span class="label">Email:</span>
            <span class="value">${escapeHtml(email)}</span>
          </div>
          <div class="field">
            <span class="label">City:</span>
            <span class="value">${escapeHtml(location)}</span>
          </div>
          <div class="field">
            <span class="label">Select Service:</span>
            <span class="value">${escapeHtml(selectService)}</span>
          </div>
          <div class="field">
            <span class="label">Guard Needs:</span>
            <span class="value">${escapeHtml(guardNeeds || 'Not specified')}</span>
          </div>
          ${startDate ? `
          <div class="field">
            <span class="label">Start Date:</span>
            <span class="value">${escapeHtml(startDate)}</span>
          </div>` : ''}
          ${endDate ? `
          <div class="field">
            <span class="label">End Date:</span>
            <span class="value">${escapeHtml(endDate)}</span>
          </div>` : ''}
          ${startTime ? `
          <div class="field">
            <span class="label">Start Time:</span>
            <span class="value">${escapeHtml(startTime)}</span>
          </div>` : ''}
          ${endTime ? `
          <div class="field">
            <span class="label">End Time:</span>
            <span class="value">${escapeHtml(endTime)}</span>
          </div>` : ''}
        </div>
        <div class="footer">
          <p>This message was sent from security base group website's quote form.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendSiteMemoUpdatedEmail(site, newMemo) {
  try {
    if (!site || !site._id) return;
    const siteId = site._id;
    const siteName = site.siteName || "Assigned Site";

    const assignedOfficers = await Officer.find({
      assignSiteIds: siteId,
      isActive: true,
      isFired: { $ne: true },
    });

    if (!assignedOfficers || assignedOfficers.length === 0) return;

    const officerIds = assignedOfficers.map((officer) => officer._id);
    const officerEmails = assignedOfficers
      .map((officer) => officer.emailAddress?.trim())
      .filter((email) => email && email.length > 0);

    const title = `📝 Site Memo Updated: ${siteName}`;
    const body = `The site memo for ${siteName} has been updated. Please review the new memo content and acknowledge it.`;

    try {
      const dataPayload = {
        type: "site_memo",
        siteId: siteId.toString(),
        siteName: siteName,
      };
      const link = "https://officer-panel.vercel.app/";

      await NotificationService.sendToMultipleUsers(
        officerIds,
        title,
        body,
        dataPayload,
        link
      );
    } catch (fcmErr) {
      console.error("Error sending FCM push notifications for site memo update:", fcmErr);
    }

    try {
      const notificationPromises = officerIds.map((officerId) =>
        createNotification({
          title,
          message: body,
          type: "site_memo",
          officerId,
          siteId,
        })
      );
      await Promise.all(notificationPromises);
    } catch (dbErr) {
      console.error("Error creating in-app notifications for site memo update:", dbErr);
    }

    if (officerEmails.length > 0) {
      try {
        const subject = `📝 Site Memo Update - ${siteName}`;
        const html = `
          <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #1E88E5, #1565C0); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; font-size: 22px;">📝 SITE MEMO UPDATED</h1>
            </div>
            
            <div style="background: #f9f9f9; padding: 25px; border: 1px solid #e0e0e0; border-top: none;">
              <p style="font-size: 16px;">Attention Officer,</p>
              
              <p style="font-size: 15px;">
                The memo content for site <strong>${siteName}</strong> has been updated.
              </p>

              <div style="padding: 15px; background: #E3F2FD; border-left: 4px solid #1976D2; border-radius: 4px; margin: 20px 0;">
                <p style="margin: 0; color: #0D47A1; font-weight: bold;">
                  📌 Action Required: Please log into the mobile application to acknowledge and sign the updated site memo.
                </p>
              </div>

              <hr style="margin: 25px 0; border: none; border-top: 1px dashed #ccc;" />
              
              <p style="font-size: 13px; color: #777; text-align: center;">
                This is an automated notification from <strong>Security Base Group</strong>.
              </p>
            </div>
          </div>
        `;

        await sendEmail(officerEmails, subject, html);
      } catch (emailErr) {
        console.error("Error sending site memo email notifications:", emailErr);
      }
    }
  } catch (err) {
    console.error("Error in sendSiteMemoUpdatedEmail:", err);
  }
}

async function sendPostOrderUpdatedEmail(site) {
  try {
    if (!site || !site._id) return;
    const siteId = site._id;
    const siteName = site.siteName || "Assigned Site";

    const assignedOfficers = await Officer.find({
      assignSiteIds: siteId,
      isActive: true,
      isFired: { $ne: true },
    });

    if (!assignedOfficers || assignedOfficers.length === 0) return;

    const officerIds = assignedOfficers.map((officer) => officer._id);
    const officerEmails = assignedOfficers
      .map((officer) => officer.emailAddress?.trim())
      .filter((email) => email && email.length > 0);

    const title = `📋 Post Order Updated: ${siteName}`;
    const body = `The post order for site ${siteName} has been updated.`;

    try {
      const dataPayload = {
        type: "post_order",
        siteId: siteId.toString(),
        siteName: siteName,
      };
      const link = "https://officer-panel.vercel.app/";

      await NotificationService.sendToMultipleUsers(
        officerIds,
        title,
        body,
        dataPayload,
        link
      );
    } catch (fcmErr) {
      console.error("Error sending FCM push notifications for post order update:", fcmErr);
    }

    try {
      const notificationPromises = officerIds.map((officerId) =>
        createNotification({
          title,
          message: body,
          type: "post_order",
          officerId,
          siteId,
        })
      );
      await Promise.all(notificationPromises);
    } catch (dbErr) {
      console.error("Error creating in-app notifications for post order update:", dbErr);
    }

    if (officerEmails.length > 0) {
      try {
        const subject = `📋 Post Order Update - ${siteName}`;
        const html = `
          <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #1E88E5, #1565C0); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0; font-size: 22px;">📋 POST ORDER UPDATED</h1>
            </div>
            
            <div style="background: #f9f9f9; padding: 25px; border: 1px solid #e0e0e0; border-top: none;">
              <p style="font-size: 16px;">Attention Officer,</p>
              
              <p style="font-size: 15px;">
                The post order for site <strong>${siteName}</strong> has been updated.
              </p>

              <div style="padding: 15px; background: #E3F2FD; border-left: 4px solid #1976D2; border-radius: 4px; margin: 20px 0;">
                <p style="margin: 0; color: #0D47A1; font-weight: bold;">
                  📌 Action Required: Please log into the mobile application to review the updated post order.
                </p>
              </div>

              <hr style="margin: 25px 0; border: none; border-top: 1px dashed #ccc;" />
              
              <p style="font-size: 13px; color: #777; text-align: center;">
                This is an automated notification from <strong>Security Base Group</strong>.
              </p>
            </div>
          </div>
        `;

        await sendEmail(officerEmails, subject, html);
      } catch (emailErr) {
        console.error("Error sending post order email notifications:", emailErr);
      }
    }
  } catch (err) {
    console.error("Error in sendPostOrderUpdatedEmail:", err);
  }
}

function getBookingNotificationTemplate(booking) {
  const userDetails = booking.userDetails || {};
  const siteDetails = booking.siteDetails || {};
  const jobDetails = booking.jobDetails || {};
  const payment = booking.payment || {};
  const consents = booking.consents || {};

  const safeEscape = (val) => {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  const customerName = `${userDetails.firstName || ""} ${userDetails.lastName || ""}`.trim() || "Not provided";
  const customerEmail = userDetails.email || "Not provided";
  const customerPhone = userDetails.phone || "Not provided";

  const formatAddress = (addr) => {
    if (!addr) return "Not provided";
    if (typeof addr === "string") return addr;
    const parts = [
      addr.line1,
      addr.city,
      [addr.state, addr.zip].filter(Boolean).join(" "),
      addr.country,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : "Not provided";
  };

  const userAddress = formatAddress(userDetails.address);
  const siteAddress = formatAddress(siteDetails.address);

  const formattedJobDate = jobDetails.date
    ? moment(jobDetails.date).format("dddd, MMMM DD, YYYY")
    : "Not specified";

  let totalAmountFormatted = "$0.00";
  if (typeof payment.totalAmount === "number") {
    totalAmountFormatted = `$${payment.totalAmount.toFixed(2)}`;
  } else if (payment.totalAmount) {
    const num = Number(payment.totalAmount);
    totalAmountFormatted = !isNaN(num) ? `$${num.toFixed(2)}` : `$${payment.totalAmount}`;
  }

  const totalHours = jobDetails.hours && jobDetails.guards
    ? `${jobDetails.hours * jobDetails.guards} hrs (${jobDetails.guards} guard(s) × ${jobDetails.hours} hrs)`
    : (jobDetails.hours ? `${jobDetails.hours} hrs` : "Not specified");

  const bookingId = booking._id ? String(booking._id) : "N/A";
  const submittedAt = booking.createdAt
    ? moment(booking.createdAt).tz("America/Los_Angeles").format("MMM DD, YYYY hh:mm A z")
    : moment().tz("America/Los_Angeles").format("MMM DD, YYYY hh:mm A z");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Security Booking Submitted</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; color: #2d3748; }
        .container { max-width: 650px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #0f2942 0%, #1a3e6f 100%); color: #ffffff; padding: 26px 20px; text-align: center; }
        .header h1 { margin: 0; font-size: 22px; letter-spacing: 0.5px; font-weight: 700; }
        .header p { margin: 8px 0 0 0; font-size: 14px; opacity: 0.9; }
        .content { padding: 22px; }
        .section { margin-bottom: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
        .section-header { background: #f8fafc; padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 700; color: #1e293b; text-transform: uppercase; letter-spacing: 0.5px; }
        .table-data { width: 100%; border-collapse: collapse; font-size: 14px; }
        .table-data td { padding: 10px 16px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
        .table-data tr:last-child td { border-bottom: none; }
        .label { width: 38%; font-weight: 600; color: #64748b; }
        .value { width: 62%; color: #1e293b; font-weight: 500; }
        .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: 700; }
        .badge-pending { background: #fef3c7; color: #92400e; }
        .badge-paid { background: #dcfce7; color: #166534; }
        .footer { background: #f8fafc; padding: 18px 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
        .footer p { margin: 4px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🛡️ SECURITY BASE GROUP</h1>
          <p>New Security Booking Submitted</p>
        </div>

        <div class="content">
          <!-- Customer Details -->
          <div class="section">
            <div class="section-header">👤 Customer Information</div>
            <table class="table-data">
              <tr>
                <td class="label">Full Name:</td>
                <td class="value"><strong>${safeEscape(customerName)}</strong></td>
              </tr>
              <tr>
                <td class="label">Email:</td>
                <td class="value">
                  ${customerEmail !== "Not provided"
      ? `<a href="mailto:${safeEscape(customerEmail)}" style="color: #1a3e6f; text-decoration: none; font-weight: 600;">${safeEscape(customerEmail)}</a>`
      : "Not provided"}
                </td>
              </tr>
              <tr>
                <td class="label">Phone:</td>
                <td class="value">
                  ${customerPhone !== "Not provided"
      ? `<a href="tel:${safeEscape(customerPhone)}" style="color: #1a3e6f; text-decoration: none; font-weight: 600;">${safeEscape(customerPhone)}</a>`
      : "Not provided"}
                </td>
              </tr>
              <tr>
                <td class="label">Billing Address:</td>
                <td class="value">${safeEscape(userAddress)}</td>
              </tr>
            </table>
          </div>

          <!-- Service & Site Details -->
          <div class="section">
            <div class="section-header">📍 Service & Site Location</div>
            <table class="table-data">
              <tr>
                <td class="label">Service Type:</td>
                <td class="value"><span class="badge" style="background: #e0f2fe; color: #0369a1;">${safeEscape(siteDetails.serviceType || "Standard Guard")}</span></td>
              </tr>
              <tr>
                <td class="label">Guard Type:</td>
                <td class="value">${safeEscape(siteDetails.guardType || "Not specified")}</td>
              </tr>
              <tr>
                <td class="label">Site Contact Name:</td>
                <td class="value">${safeEscape(siteDetails.contactName || "Same as Customer")}</td>
              </tr>
              <tr>
                <td class="label">Site Contact Phone:</td>
                <td class="value">
                  ${siteDetails.contactPhone
      ? `<a href="tel:${safeEscape(siteDetails.contactPhone)}" style="color: #1a3e6f; text-decoration: none;">${safeEscape(siteDetails.contactPhone)}</a>`
      : "Not provided"}
                </td>
              </tr>
              <tr>
                <td class="label">Site Address:</td>
                <td class="value"><strong>${safeEscape(siteAddress)}</strong></td>
              </tr>
            </table>
          </div>

          <!-- Schedule & Requirements -->
          <div class="section">
            <div class="section-header">📅 Schedule & Requirements</div>
            <table class="table-data">
              <tr>
                <td class="label">Service Date:</td>
                <td class="value"><strong>${safeEscape(formattedJobDate)}</strong></td>
              </tr>
              <tr>
                <td class="label">Start Time:</td>
                <td class="value">${safeEscape(jobDetails.time || "Not specified")}</td>
              </tr>
              <tr>
                <td class="label">Guards Requested:</td>
                <td class="value">${safeEscape(jobDetails.guards ? String(jobDetails.guards) : "Not specified")}</td>
              </tr>
              <tr>
                <td class="label">Hours per Guard:</td>
                <td class="value">${safeEscape(jobDetails.hours ? `${jobDetails.hours} hrs` : "Not specified")}</td>
              </tr>
              <tr>
                <td class="label">Total Guard Hours:</td>
                <td class="value"><strong>${safeEscape(totalHours)}</strong></td>
              </tr>
              ${jobDetails.details ? `
              <tr>
                <td class="label">Job Details / Notes:</td>
                <td class="value" style="background: #fdfaf2; padding: 12px; border-radius: 4px; border: 1px solid #fef3c7; color: #78350f;">
                  ${safeEscape(jobDetails.details)}
                </td>
              </tr>
              ` : ''}
            </table>
          </div>

          <!-- Payment Details -->
          <div class="section">
            <div class="section-header">💳 Payment Information</div>
            <table class="table-data">
              <tr>
                <td class="label">Total Amount:</td>
                <td class="value"><span style="font-size: 17px; font-weight: 700; color: #166534;">${safeEscape(totalAmountFormatted)}</span></td>
              </tr>
              <tr>
                <td class="label">Payment Status:</td>
                <td class="value">
                  <span class="badge ${payment.paymentStatus === 'paid' ? 'badge-paid' : 'badge-pending'}">
                    ${safeEscape((payment.paymentStatus || "pending").toUpperCase())}
                  </span>
                </td>
              </tr>
            </table>
          </div>

          <!-- Reference & Metadata -->
          <div class="section">
            <div class="section-header">ℹ️ Booking Details</div>
            <table class="table-data">
              <tr>
                <td class="label">Booking ID:</td>
                <td class="value" style="font-family: monospace; font-size: 12px;">${safeEscape(bookingId)}</td>
              </tr>
              <tr>
                <td class="label">Submitted At:</td>
                <td class="value">${safeEscape(submittedAt)}</td>
              </tr>
              <tr>
                <td class="label">Consents:</td>
                <td class="value" style="font-size: 12px; color: #64748b;">
                  Terms: ${consents.terms ? '✅ Agreed' : '❌ No'} | 
                  Privacy: ${consents.privacy ? '✅ Agreed' : '❌ No'} | 
                  Promo: ${consents.promo ? '✅ Yes' : 'No'}
                </td>
              </tr>
            </table>
          </div>
        </div>

        <div class="footer">
          <p><strong>Security Base Group Booking System</strong></p>
          <p>This automated notification was generated upon new booking submission.</p>
          <p>Recipients: operations@securitybasegroup.com, sale@securitybasegroup.com, sales@securitybasegroup.com, gurleenkaur58881@gmail.com</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

const BOOKING_NOTIFICATION_RECIPIENTS = [
  "operations@securitybasegroup.com",
  "sale@securitybasegroup.com",
  "sales@securitybasegroup.com",
  "gurleenkaur58881@gmail.com",
];

async function sendBookingNotificationEmail(bookingData, recipients = BOOKING_NOTIFICATION_RECIPIENTS) {
  try {
    const booking = bookingData?.toObject ? bookingData.toObject() : (bookingData || {});
    const userDetails = booking.userDetails || {};
    const siteDetails = booking.siteDetails || {};

    const customerName = `${userDetails.firstName || ""} ${userDetails.lastName || ""}`.trim() || userDetails.email || "Customer";
    const serviceType = siteDetails.serviceType || "Security Service";

    const subject = `🛡️ New Security Booking Submitted - ${customerName} (${serviceType})`;

    const html = getBookingNotificationTemplate(booking);

    await sendEmail(recipients, subject, html);
    return { success: true };
  } catch (error) {
    console.error("Error sending booking notification email:", error.response?.data || error.message);
    return { success: false, error: error.message };
  }
}

async function sendVacationCoverageCancelledEmail({
  relievingOfficer,
  originalOfficer,
  vacation,
  siteNames = [],
  shifts = []
}) {
  try {
    if (!relievingOfficer || !relievingOfficer.emailAddress) {
      return false;
    }

    const relievingName = `${relievingOfficer.firstName || "Officer"} ${relievingOfficer.lastName || ""}`.trim();
    const originalName = originalOfficer
      ? `${originalOfficer.firstName || ""} ${originalOfficer.lastName || ""}`.trim()
      : "the requesting officer";

    const sitesFormatted = siteNames.length ? siteNames.filter(Boolean).join(", ") : "Assigned Site";

    let vacationDatesFormatted = "N/A";
    if (vacation?.startDate && vacation?.endDate) {
      const startFormatted = moment.utc(vacation.startDate).format("MMM DD, YYYY");
      const endFormatted = moment.utc(vacation.endDate).format("MMM DD, YYYY");
      vacationDatesFormatted = startFormatted === endFormatted
        ? startFormatted
        : `${startFormatted} to ${endFormatted}`;
    }

    let shiftListHtml = "";
    if (Array.isArray(shifts) && shifts.length > 0) {
      shiftListHtml = shifts
        .map((s) => {
          const dayDate = s.date ? moment.utc(s.date).format("ddd, MMM DD, YYYY") : (s.day || "");
          const startTime = s.startDateTime ? moment(s.startDateTime).format("hh:mm A") : "";
          const endTime = s.endDateTime ? moment(s.endDateTime).format("hh:mm A") : "";
          const siteStr = s.siteName ? ` - <i>${s.siteName}</i>` : "";
          return `<li style="margin: 6px 0;"><strong>${dayDate}</strong>: ${startTime} - ${endTime}${siteStr}</li>`;
        })
        .join("");
    }

    const subject = `Notice: Shift Coverage Cancelled for ${sitesFormatted}`;

    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e0e0e0; border-radius: 8px; line-height: 1.6;">
        <div style="border-bottom: 2px solid #d9534f; padding-bottom: 12px; margin-bottom: 20px;">
          <h2 style="color: #d9534f; margin: 0; font-size: 22px;">Shift Coverage Cancelled</h2>
        </div>

        <p style="font-size: 15px;">Hello <strong>${relievingName}</strong>,</p>

        <p style="font-size: 14px;">
          Please be informed that the shift coverage (call-off) schedule previously assigned to you for <strong>${originalName}</strong> has been <strong>cancelled and removed</strong> because the vacation request was deleted.
        </p>

        <div style="background-color: #fdf7f7; border-left: 4px solid #d9534f; padding: 16px; margin: 20px 0; border-radius: 4px;">
          <h4 style="margin: 0 0 10px 0; color: #c9302c; font-size: 15px;">Cancelled Shift Information</h4>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Requesting Officer:</strong> ${originalName}</p>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Site:</strong> ${sitesFormatted}</p>
          <p style="margin: 4px 0; font-size: 13px;"><strong>Vacation Period:</strong> ${vacationDatesFormatted}</p>
          ${shiftListHtml ? `
            <p style="margin: 10px 0 4px 0; font-size: 13px;"><strong>Cancelled Shift Times:</strong></p>
            <ul style="margin: 0 0 0 20px; padding: 0; font-size: 13px;">
              ${shiftListHtml}
            </ul>
          ` : ""}
        </div>

        <p style="font-size: 14px;">
          <strong>You are no longer scheduled to cover this shift.</strong> The shift has been automatically returned and reassigned to <strong>${originalName}</strong>.
        </p>

        <p style="font-size: 14px;">
          Please log into your Officer Portal to review your up-to-date schedule.
        </p>

        <div style="margin-top: 30px; padding-top: 16px; border-top: 1px solid #eee;">
          <p style="margin: 0; font-size: 14px;">Thank you,</p>
          <p style="margin: 2px 0 0 0; font-size: 14px; font-weight: bold; color: #1f5f8b;">Security Base Group Management</p>
          <p style="font-size: 11px; color: #999; margin-top: 16px;">This is an automated system notification. Please do not reply directly to this email.</p>
        </div>
      </div>
    `;

    await sendEmail(relievingOfficer.emailAddress.trim(), subject, html);
    return true;
  } catch (error) {
    console.error("Error sending vacation coverage cancelled email:", error.message);
    return false;
  }
}

async function sendVacationCoverageAssignedEmail({
  relievingOfficer,
  originalOfficer,
  shifts = [],
  vacation = {},
}) {
  try {
    if (!relievingOfficer?.emailAddress?.trim()) {
      return false;
    }

    const escapeHtml = (value) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    const relievingName =
      `${relievingOfficer.firstName || "Officer"} ${relievingOfficer.lastName || ""}`.trim();
    const originalName =
      `${originalOfficer?.firstName || ""} ${originalOfficer?.lastName || ""}`.trim() ||
      "the requesting officer";
    const shiftList = shifts
      .map((shift) => {
        const shiftDate = moment.utc(shift.startDateTime).format("ddd, MMM DD, YYYY");
        const startTime = moment(shift.startDateTime).format("hh:mm A");
        const endTime = moment(shift.endDateTime).format("hh:mm A");
        const site = shift.siteName
          ? `<strong>${escapeHtml(shift.siteName)}</strong>`
          : "Assigned Site";
        const siteAddress = shift.siteAddress
          ? ` — ${escapeHtml(shift.siteAddress)}`
          : "";

        return `<li><strong>${shiftDate}</strong>: ${startTime} - ${endTime} at ${site}${siteAddress}</li>`;
      })
      .join("");

    const vacationStart = vacation?.startDate
      ? moment.utc(vacation.startDate).format("ddd, MMM DD, YYYY")
      : "";
    const vacationEnd = vacation?.endDate
      ? moment.utc(vacation.endDate).format("ddd, MMM DD, YYYY")
      : vacationStart;
    const vacationStartTime = vacation?.startTime
      ? moment(vacation.startTime, "HH:mm").format("hh:mm A")
      : "";
    const vacationEndTime = vacation?.endTime
      ? moment(vacation.endTime, "HH:mm").format("hh:mm A")
      : "";
    const vacationInfo = vacationStart
      ? `<p><strong>Vacation period:</strong> ${escapeHtml(vacationStart)}${vacationStartTime ? ` at ${escapeHtml(vacationStartTime)}` : ""} to ${escapeHtml(vacationEnd)}${vacationEndTime ? ` at ${escapeHtml(vacationEndTime)}` : ""}</p>`
      : "";
    const subject = `Vacation Coverage Assigned for ${originalName}`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6;">
        <h2 style="color: #1f5f8b;">Vacation Coverage Assignment</h2>
        <p>Hello <strong>${escapeHtml(relievingName)}</strong>,</p>
        <p>You have been assigned to cover the following shifts for <strong>${escapeHtml(originalName)}</strong>:</p>
        ${vacationInfo}
        ${shiftList ? `<ul>${shiftList}</ul>` : "<p>Individual shift and site details are not available yet. Please review your Officer Portal for the latest schedule.</p>"}
        <p>Please review your schedule in the Officer Portal and contact management if any details need clarification.</p>
        <p>Thank you,<br><strong>Security Base Group Management</strong></p>
        <p style="font-size: 11px; color: #999;">This is an automated system notification. Please do not reply directly to this email.</p>
      </div>
    `;

    await sendEmail(relievingOfficer.emailAddress.trim(), subject, html);
    return true;
  } catch (error) {
    console.error("Error sending vacation coverage assignment email:", error.message);
    return false;
  }
}

const escapeVacationHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatVacationPeriodText = (vacation = {}) => {
  const start = vacation?.startDate
    ? moment.utc(vacation.startDate).format("ddd, MMM DD, YYYY")
    : "";
  const end = vacation?.endDate
    ? moment.utc(vacation.endDate).format("ddd, MMM DD, YYYY")
    : start;
  if (!start) return "";
  return start === end ? start : `${start} to ${end}`;
};

async function sendVacationCoverageAcceptedAdminEmail({
  adminEmail,
  acceptingOfficer,
  originalOfficer,
  vacation = {},
}) {
  try {
    if (!adminEmail?.trim()) return false;
    const acceptingName =
      `${acceptingOfficer?.firstName || "Officer"} ${acceptingOfficer?.lastName || ""}`.trim();
    const originalName =
      `${originalOfficer?.firstName || "Officer"} ${originalOfficer?.lastName || ""}`.trim();
    const period = formatVacationPeriodText(vacation);
    const reviewUrl = `https://officer-apps.vercel.app/officers/vacation-request${vacation?._id ? `?id=${vacation._id}` : ""}`;
    const subject = `Coverage Accepted (Approval Needed): ${acceptingName} for ${originalName}`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6;">
        <h2 style="color: #084e8a;">Vacation Coverage Accepted — Approval Required</h2>
        <p><strong>${escapeVacationHtml(acceptingName)}</strong> has accepted shift coverage for <strong>${escapeVacationHtml(originalName)}</strong>.</p>
        ${period ? `<p><strong>Leave Period:</strong> ${escapeVacationHtml(period)}</p>` : ""}
        <p>Please review and approve this request in the Admin Panel.</p>
        <p style="margin: 20px 0;">
          <a href="${reviewUrl}" style="display: inline-block; padding: 10px 20px; background-color: #084e8a; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold;">Review Vacation Request</a>
        </p>
        <p style="font-size: 11px; color: #999;">This is an automated system notification.</p>
      </div>
    `;
    await sendEmail(adminEmail.trim(), subject, html);
    return true;
  } catch (error) {
    console.error("Error sending admin coverage accepted email:", error.message);
    return false;
  }
}

async function sendVacationCoverageAcceptedOfficerEmail({
  acceptingOfficer,
  originalOfficer,
  vacation = {},
}) {
  try {
    if (!acceptingOfficer?.emailAddress?.trim()) return false;
    const acceptingName =
      `${acceptingOfficer.firstName || "Officer"} ${acceptingOfficer.lastName || ""}`.trim();
    const originalName =
      `${originalOfficer?.firstName || "Fellow Officer"} ${originalOfficer?.lastName || ""}`.trim();
    const period = formatVacationPeriodText(vacation);
    const subject = `Coverage Request Submitted — Pending Admin Approval`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6;">
        <h2 style="color: #084e8a;">Coverage Acceptance Received</h2>
        <p>Hello <strong>${escapeVacationHtml(acceptingName)}</strong>,</p>
        <p>Thank you for accepting shift coverage for <strong>${escapeVacationHtml(originalName)}</strong>${period ? ` (${escapeVacationHtml(period)})` : ""}.</p>
        <p>Your request has been sent to management for approval. We will notify you once the admin approves it.</p>
        <p>Thank you,<br><strong>Security Base Group Management</strong></p>
        <p style="font-size: 11px; color: #999;">This is an automated system notification. Please do not reply directly to this email.</p>
      </div>
    `;
    await sendEmail(acceptingOfficer.emailAddress.trim(), subject, html);
    return true;
  } catch (error) {
    console.error("Error sending officer coverage pending email:", error.message);
    return false;
  }
}

async function sendVacationApprovedOriginalOfficerEmail({
  originalOfficer,
  relievingOfficer,
  vacation = {},
}) {
  try {
    if (!originalOfficer?.emailAddress?.trim()) return false;
    const originalName =
      `${originalOfficer.firstName || "Officer"} ${originalOfficer.lastName || ""}`.trim();
    const relievingName = relievingOfficer
      ? `${relievingOfficer.firstName || ""} ${relievingOfficer.lastName || ""}`.trim()
      : "";
    const period = formatVacationPeriodText(vacation);
    const subject = `Your Leave Request Has Been Approved`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 24px; line-height: 1.6;">
        <h2 style="color: #16a34a;">Leave Request Approved</h2>
        <p>Hello <strong>${escapeVacationHtml(originalName)}</strong>,</p>
        <p>Your leave request${period ? ` for <strong>${escapeVacationHtml(period)}</strong>` : ""} has been approved by management.</p>
        ${relievingName ? `<p><strong>Relieving Officer:</strong> ${escapeVacationHtml(relievingName)}</p>` : ""}
        <p>Thank you,<br><strong>Security Base Group Management</strong></p>
        <p style="font-size: 11px; color: #999;">This is an automated system notification. Please do not reply directly to this email.</p>
      </div>
    `;
    await sendEmail(originalOfficer.emailAddress.trim(), subject, html);
    return true;
  } catch (error) {
    console.error("Error sending leave approved email to original officer:", error.message);
    return false;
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
  sendVacationRequestNotification,
  sendApplicationConfirmationEmail,
  sendNewApplicationNotificationEmail,
  sendApplicationStatusChangeEmail,
  sendBreakNotification,
  sendClockOutMissedNotification,
  sendHourlyReportEmail,
  sendClockOutReminderToOfficer,
  sendDisciplinaryEmail,
  getQuoteRequestTemplate,
  sendSiteMemoUpdatedEmail,
  sendPostOrderUpdatedEmail,
  getBookingNotificationTemplate,
  sendBookingNotificationEmail,
  sendVacationCoverageCancelledEmail,
  sendVacationCoverageAssignedEmail,
  sendVacationCoverageAcceptedAdminEmail,
  sendVacationCoverageAcceptedOfficerEmail,
  sendVacationApprovedOriginalOfficerEmail,
};
