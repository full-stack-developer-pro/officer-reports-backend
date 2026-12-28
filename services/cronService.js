const Officer = require("../models/officersModel");
const Vacation = require("../models/vacationRequestModel");
const Tool = require("../models/toolModel");
const emailService = require("./emailService");
const { createNotification } = require("./notificationService");
const Schedule = require("../models/scheduleModel");
const ClockInOut = require("../models/clockInOutModel");
const Site = require("../models/sitesModel");
const moment = require("moment-timezone");
const cron = require("node-cron");
const ActiveSession = require("../models/activeStatusModel");
const Notification = require("../models/notificationModel");
const Subscription = require("../models/subscriptionModel");
const Insurance = require("../models/insuranceModel");
const License = require("../models/licenseModel");
const HourlyReport = require("../models/hourlyReportModel");
const DARReport = require("../models/dailyActivityReportModel");
const OfficerPhotos = require("../models/officerPhotosModel");
const DisciplinaryAction = require("../models/disciplinaryActionReport");
const AutomatedEmailModel = require("../models/automationEmailModel");
const AutomationEmailLogModel = require("../models/automationEmailLogModel");
const { deleteCloudinaryFiles } = require("./multerService");
const {
  formatHoursAndMinutesByMinutes,
  calculateTotalMinutes,
  createOrUpdateTimeSheet,
} = require("./helper");
const TimeSheet = require("../models/timesheetModel");

const logAutomationEmail = async (emailData) => {
  try {
    await AutomationEmailLogModel.create(emailData);
  } catch (err) {
    console.error("Error logging automation email:", err);
  }
};

const getClientReminderRecipients = () => {
  const recipientCsv = "sales@securitybasegroup.com, gurleenkaur58881@gmail.com";

  return recipientCsv.split(",").map((email) => email.trim()).filter(Boolean);
};

const sendClientStartDateReminderEmails = async () => {
  try {
    const recipientEmails = getClientReminderRecipients();
    if (!recipientEmails.length) {
      return;
    }

    const nowLa = moment().tz("America/Los_Angeles");
    const nowLaMinute = nowLa.clone().startOf("minute");

    const sites = await Site.find({
      startDateTime: { $ne: null },
    })
      .select("clientId companyName displayName siteName startDateTime")
      .populate("clientId", "clientName companyName isDeleted");

    for (const site of sites) {
      if (!site.startDateTime || site.clientId?.isDeleted) {
        continue;
      }

      const startUtc = moment.utc(site.startDateTime);
      if (!startUtc.isValid()) {
        continue;
      }

      const startLocalStr = startUtc.format("YYYY-MM-DD HH:mm:ss");
      const startLa = moment.tz(startLocalStr, "America/Los_Angeles");
      const reminderLa = startLa.clone().subtract(1, "day");

      const reminderTimeLa = reminderLa.clone().startOf("minute");

      if (!nowLaMinute.isSame(reminderTimeLa, "minute")) {
        continue;
      }

      const clientName =
        site.clientId?.clientName ||
        site.clientId?.companyName ||
        site.displayName ||
        site.siteName ||
        site.companyName ||
        "Client";
      const formattedStart = startLa.format("DD MMMM YYYY hh:mm A");
      const formattedReminder = reminderLa.format("DD MMMM YYYY hh:mm A");

      const subject = `Action Required: Create schedule for ${clientName}`;
      const html = `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f4f7f9; border-radius: 8px;">
          <div style="background-color: #1f5f8b; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h2 style="color: #ffffff; margin: 0; font-size: 20px;">🗓️ Client Schedule Start Date Reminder</h2>
          </div>
          <div style="background-color: #ffffff; padding: 24px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0; border-top: none;">
            <p style="font-size: 15px; color: #333333; margin-top: 0;">Hello Admin,</p>
            <p style="font-size: 14px; color: #555555; line-height: 1.6;">
              This is a reminder that the client <strong>${clientName}</strong> is scheduled to start service soon.
            </p>
            
            <div style="background-color: #eef6fc; border-left: 4px solid #1f5f8b; padding: 16px; margin: 20px 0; border-radius: 4px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #666666; width: 140px;"><strong>Client Name:</strong></td>
                  <td style="padding: 6px 0; color: #1f5f8b; font-weight: bold;">${clientName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #666666;"><strong>Start Date & Time:</strong></td>
                  <td style="padding: 6px 0; color: #333333; font-weight: bold;">${formattedStart}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #666666;"><strong>Reminder Trigger:</strong></td>
                  <td style="padding: 6px 0; color: #2e7d32; font-weight: bold;">${formattedReminder}</td>
                </tr>
              </table>
            </div>

            <div style="background-color: #fff9e6; border: 1px solid #ffe082; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #7f6000; margin-bottom: 20px;">
              ⏰ <strong>Notice:</strong> This automated notification is sent <strong>1 day (24 hours in advance)</strong> before the client's configured start date/time.
            </div>

            <p style="font-size: 14px; color: #333333; line-height: 1.5;">
              <strong>Action Required:</strong> Please ensure a schedule is created for this client in the system prior to the start date.
            </p>
            <p style="font-size: 13px; color: #777777; font-style: italic;">
              If a schedule has already been created for this client, you may safely ignore this email.
            </p>
            <hr style="border: none; border-top: 1px solid #eeeeee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #999999; text-align: center; margin-bottom: 0;">
              This is an automated notification from Security Base Group system.
            </p>
          </div>
        </div>
      `;

      try {
        await emailService.sendEmail(recipientEmails, subject, html);

        await Site.updateOne(
          { _id: site._id },
          { $set: { startDateTime: null } }
        );

        await logAutomationEmail({
          type: "client-start-date-reminder",
          recipient: recipientEmails.join(","),
          subject,
          content: html,
          status: "success",
        });
      } catch (error) {
        console.error("Error sending client start reminder email:", error.message);

        await logAutomationEmail({
          type: "client-start-date-reminder",
          recipient: recipientEmails.join(","),
          subject,
          content: html,
          status: "failed",
          errorMessage: error.message,
        });
      }
    }
  } catch (error) {
    console.error("Error in client start reminder cron:", error.message);
  }
};

const sendExpiryReminders = async (silent = false) => {
  try {
    const errorLog = silent ? () => { } : console.error;

    const officers = await Officer.find({
      role: "officer",
      documentDetails: { $exists: true, $ne: [] },
    });

    // const ADMIN_EMAILS = ["Sbghumanresources023@gmail.com"];
    const ADMIN_EMAILS = ["teamsupport@securitybasegroup.com"];

    const adminEmails = ADMIN_EMAILS;

    for (const officer of officers) {
      if (!officer.emailAddress) continue;

      for (const doc of officer.documentDetails) {
        if (!doc.expiryDate) continue;

        const reminder = checkAndPrepareReminder(
          doc.documentName || "Document",
          doc.expiryDate
        );

        if (reminder.sendReminder) {
          const subject = reminder.isPostExpiry
            ? `${reminder.docType} Expired - ${reminder.timeFrame} Ago`
            : `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

          const officerMessage = generateOfficerMessage(officer, reminder);
          const adminMessage = generateAdminMessage(officer, reminder);

          try {
            await createNotification({
              title: `${reminder.docType} Expiry Reminder`,
              message: `${officer.firstName} ${officer.lastName}'s ${reminder.docType
                } ${reminder.isPostExpiry ? "has expired" : "will expire"
                } on ${reminder.expiryDate.toDateString()}.`,
              type: "document_expiry",
              officerId: officer._id,
            });

            await emailService.sendEmail(
              officer.emailAddress,
              subject,
              officerMessage
            );

            await Promise.all(
              adminEmails.map((email) =>
                emailService.sendEmail(email, subject, adminMessage)
              )
            );
          } catch (emailError) {
            errorLog("Email Sending Error:", emailError);
          }
        }
      }
    }

    const admins = await Officer.find({ role: "admin" });

    for (const admin of admins) {
      if (!admin.emailAddress || !admin.documentDetails) continue;

      for (const doc of admin.documentDetails) {
        if (!doc.expiryDate) continue;

        const reminder = checkAndPrepareReminder(
          doc.documentName || "Document",
          doc.expiryDate
        );

        if (reminder.sendReminder) {
          const subject = reminder.isPostExpiry
            ? `${reminder.docType} Expired - ${reminder.timeFrame} Ago`
            : `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

          const adminSelfMessage = reminder.isPostExpiry
            ? `
<p>Dear ${admin.firstName} ${admin.lastName},</p>

<p>This is an important reminder that your <strong>${reminder.docType
            }</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>Please renew and update this document in the system as soon as possible to avoid any disruptions to administrative processes.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>Thank you for your immediate attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`
            : `
<p>Dear ${admin.firstName} ${admin.lastName},</p>

<p>This is a friendly reminder that your <strong>${reminder.docType
            }</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To avoid any disruptions, please ensure this document is renewed and updated in the system before the expiry date.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>Thank you for your attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`;

          await createNotification({
            title: `${reminder.docType} Expiry Reminder`,
            message: `Admin ${admin.firstName} ${admin.lastName} ${reminder.isPostExpiry ? "has an expired" : "has an upcoming"
              } document: ${reminder.docType}`,
            type: "document_expiry",
            officerId: admin._id,
          });

          try {
            await emailService.sendEmail(
              admin.emailAddress,
              subject,
              adminSelfMessage
            );
          } catch (emailError) {
            errorLog("Email error:", emailError);
          }
        }
      }
    }

    const tools = await Tool.find({ expiryDate: { $exists: true, $ne: null } });

    for (const tool of tools) {
      const reminder = checkAndPrepareReminder(
        "Tool Subscription",
        tool.expiryDate
      );

      if (reminder.sendReminder) {
        const subject = reminder.isPostExpiry
          ? `${tool.toolName} Expired - ${reminder.timeFrame} Ago`
          : `${tool.toolName} Expiry Reminder - ${reminder.timeFrame} Left`;

        const adminToolMessage = reminder.isPostExpiry
          ? `
<p>Dear Admin,</p>

<p>This is an important reminder that the subscription for <strong>${tool.toolName
          }</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>Please take the necessary steps to renew the subscription as soon as possible to ensure uninterrupted access to this tool.</p>

<p>If you have already completed the renewal process, kindly disregard this message.</p>

<p>Thank you for your immediate attention.</p>

<p>Regards,<br/>Security Base Group</p>
`
          : `
<p>Dear Admin,</p>

<p>This is a friendly reminder that the subscription for <strong>${tool.toolName
          }</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To ensure uninterrupted access to this tool, please take the necessary steps to renew the subscription before the expiry date.</p>

<p>If you have already completed the renewal process, kindly disregard this message.</p>

<p>Thank you for your attention.</p>

<p>Regards,<br/>Security Base Group</p>
`;

        await createNotification({
          title: `Tool Subscription Expiry`,
          message: `${tool.toolName} subscription ${reminder.isPostExpiry ? "expired" : "will expire"
            } on ${reminder.expiryDate.toDateString()}.`,
          type: "tool_expiry",
          toolId: tool._id,
        });

        try {
          await Promise.all(
            adminEmails.map((email) =>
              emailService.sendEmail(email, subject, adminToolMessage)
            )
          );
        } catch (emailError) {
          errorLog("Email error:", emailError);
        }
      }
    }
  } catch (err) {
    if (!silent) console.error("Error in reminder cron:", err);
  }
};

const sendHRExpiryReminders = async (silent = false) => {
  try {
    const errorLog = silent ? () => { } : console.error;
    const HR_EMAIL = "Sbghumanresources023@gmail.com";

    const subscriptions = await Subscription.find({
      expiryDate: { $exists: true, $ne: null },
    });

    for (const sub of subscriptions) {
      const reminder = checkAndPrepareReminder("Subscription", sub.expiryDate);
      if (reminder.sendReminder) {
        const subject = reminder.isPostExpiry
          ? `Subscription Expired: ${sub.subscriptionName} - ${reminder.timeFrame} Ago`
          : `Subscription Expiry Reminder: ${sub.subscriptionName} - ${reminder.timeFrame} Left`;

        const message = generateHRMessage(
          sub.subscriptionName,
          "Subscription",
          sub,
          reminder
        );

        try {
          await createNotification({
            title: `Subscription Expiry`,
            message: `Subscription ${sub.subscriptionName} ${reminder.isPostExpiry ? "expired" : "will expire"
              } on ${reminder.expiryDate.toDateString()}.`,
            type: "subscription_expiry",
          });
          await emailService.sendEmail(HR_EMAIL, subject, message);
        } catch (emailError) {
          errorLog("HR Email Error (Subscription):", emailError);
        }
      }
    }

    const insurances = await Insurance.find({
      expiryDate: { $exists: true, $ne: null },
    });
    for (const insurance of insurances) {
      const reminder = checkAndPrepareReminder(
        "Insurance",
        insurance.expiryDate
      );
      if (reminder.sendReminder) {
        const subject = reminder.isPostExpiry
          ? `Insurance Expired: ${insurance.insuranceName} - ${reminder.timeFrame} Ago`
          : `Insurance Expiry Reminder: ${insurance.insuranceName} - ${reminder.timeFrame} Left`;

        const message = generateHRMessage(
          insurance.insuranceName,
          "Insurance",
          insurance,
          reminder
        );

        try {
          await createNotification({
            title: `Insurance Expiry`,
            message: `Insurance ${insurance.insuranceName} ${reminder.isPostExpiry ? "expired" : "will expire"
              } on ${reminder.expiryDate.toDateString()}.`,
            type: "insurance_expiry",
          });
          await emailService.sendEmail(HR_EMAIL, subject, message);
        } catch (emailError) {
          errorLog("HR Email Error (Insurance):", emailError);
        }
      }
    }

    const licenses = await License.find({
      expiryDate: { $exists: true, $ne: null },
    });
    for (const license of licenses) {
      const reminder = checkAndPrepareReminder("License", license.expiryDate);
      if (reminder.sendReminder) {
        const subject = reminder.isPostExpiry
          ? `License Expired: ${license.licenseName} - ${reminder.timeFrame} Ago`
          : `License Expiry Reminder: ${license.licenseName} - ${reminder.timeFrame} Left`;

        const message = generateHRMessage(
          license.licenseName,
          "License",
          license,
          reminder
        );

        try {
          await createNotification({
            title: `License Expiry`,
            message: `License ${license.licenseName} ${reminder.isPostExpiry ? "expired" : "will expire"
              } on ${reminder.expiryDate.toDateString()}.`,
            type: "license_expiry",
          });
          await emailService.sendEmail(HR_EMAIL, subject, message);
        } catch (emailError) {
          errorLog("HR Email Error (License):", emailError);
        }
      }
    }
  } catch (err) {
    if (!silent) console.error("Error in HR reminder cron:", err);
  }
};

const generateHRMessage = (name, type, data, reminder) => {
  const expiryDateStr = reminder.expiryDate.toDateString();
  if (reminder.isPostExpiry) {
    return `
<p>Dear HR Team,</p>

<p>This is an important reminder that the <strong>${type}: ${name}</strong> <span style="color:red;">expired on ${expiryDateStr}</span>.</p>

<p>Please take the necessary steps to renew this ${type.toLowerCase()} as soon as possible.</p>

<p><strong>Details:</strong></p>
<ul>
  <li>Email associated: ${data.email || "N/A"}</li>
  <li>Account Number: ${data.accountNumber || "N/A"}</li>
</ul>

<p>If you have already completed the renewal process, kindly disregard this message.</p>

<p>Regards,<br/>Security Base Group</p>
`;
  } else {
    return `
<p>Dear HR Team,</p>

<p>This is a friendly reminder that the <strong>${type}: ${name}</strong> is set to expire on <strong>${expiryDateStr}</strong>.</p>

<p>To ensure uninterrupted service, please take the necessary steps to renew this ${type.toLowerCase()} before the expiry date.</p>

<p><strong>Details:</strong></p>
<ul>
  <li>Email associated: ${data.email || "N/A"}</li>
  <li>Account Number: ${data.accountNumber || "N/A"}</li>
</ul>

<p>If you have already completed the renewal process, kindly disregard this message.</p>

<p>Regards,<br/>Security Base Group</p>
`;
  }
};

const checkAndPrepareReminder = (docType, expiryDate) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);

  const fifteenDaysBefore = new Date(expiry);
  fifteenDaysBefore.setDate(fifteenDaysBefore.getDate() - 15);

  const oneWeekBefore = new Date(expiry);
  oneWeekBefore.setDate(oneWeekBefore.getDate() - 7);

  const oneMonthBefore = new Date(expiry);
  oneMonthBefore.setMonth(oneMonthBefore.getMonth() - 1);

  const oneWeekAfter = new Date(expiry);
  oneWeekAfter.setDate(oneWeekAfter.getDate() + 7);

  const oneMonthAfter = new Date(expiry);
  oneMonthAfter.setMonth(oneMonthAfter.getMonth() + 1);

  let sendReminder = false;
  let timeFrame = "";
  let isPostExpiry = false;

  if (isSameDay(today, oneMonthBefore)) {
    sendReminder = true;
    timeFrame = "1 month";
  } else if (isSameDay(today, fifteenDaysBefore)) {
    sendReminder = true;
    timeFrame = "15 days";
  } else if (isSameDay(today, oneWeekBefore)) {
    sendReminder = true;
    timeFrame = "1 week";
  } else if (isSameDay(today, oneWeekAfter)) {
    sendReminder = true;
    timeFrame = "1 week";
    isPostExpiry = true;
  } else if (isSameDay(today, oneMonthAfter)) {
    sendReminder = true;
    timeFrame = "1 month";
    isPostExpiry = true;
  }

  return { docType, expiryDate, sendReminder, timeFrame, isPostExpiry };
};

const isSameDay = (date1, date2) => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

const generateOfficerMessage = (officer, reminder) => {
  if (reminder.isPostExpiry) {
    return `
<p>Dear ${officer.firstName} ${officer.lastName},</p>

<p>This is an important reminder that your <strong>${reminder.docType
      }</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>Please renew and update this document in our system as soon as possible to avoid any disruptions to your role or responsibilities.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>For any questions or assistance, please contact your administrator.</p>

<p>Thank you for your immediate attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`;
  } else {
    return `
<p>Dear ${officer.firstName} ${officer.lastName},</p>

<p>We hope this message finds you well.</p>

<p>This is a friendly reminder that your <strong>${reminder.docType
      }</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>. To avoid any disruptions to your role or responsibilities, please ensure this document is renewed and updated in our system before the expiry date.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>For any questions or assistance, please contact your administrator.</p>

<p>Thank you for your attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`;
  }
};

const generateAdminMessage = (officer, reminder) => {
  if (reminder.isPostExpiry) {
    return `
<p>Dear Admin,</p>

<p>Please be advised that <strong>${officer.firstName} ${officer.lastName
      }</strong>'s <strong>${reminder.docType
      }</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

<p>Your prompt attention to this matter is appreciated.</p>

<p>Regards,<br/>Security Base Group</p>
`;
  } else {
    return `
<p>Dear Admin,</p>

<p>Please be advised that <strong>${officer.firstName} ${officer.lastName
      }</strong>'s <strong>${reminder.docType
      }</strong> is due to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

<p>Your prompt attention to this matter is appreciated.</p>

<p>Regards,<br/>Security Base Group</p>
`;
  }
};

const sendSiteVisitReminders = async () => {
  try {
    const today = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(today.getMonth() - 1);

    const startOfDay = new Date(oneMonthAgo.setHours(0, 0, 0, 0));
    const endOfDay = new Date(oneMonthAgo.setHours(23, 59, 59, 999));

    const sitesToRemind = await Site.find({
      lastSiteVisitDate: { $gte: startOfDay, $lte: endOfDay },
    });

    if (!sitesToRemind.length) {
      return;
    }

    for (const site of sitesToRemind) {
      await createNotification({
        title: `Monthly Site Visit Reminder`,
        message: `Site ${site.siteName} was last visited 1 month ago.`,
        type: "site_visit",
        siteId: site._id,
      });

      await emailService.sendSiteVisitReminderEmail(site);
    }
  } catch (error) {
    console.error("Error in site visit reminder cron:", error.message);
  }
};

async function sendLateOfficerNotification(
  officerName,
  phoneNumber,
  siteName,
  startTime,
  nowCA,
  officerId,
  siteId
) {
  try {
    const subject = `🚨 Officer Late for Shift - Immediate Attention Required`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d9534f;">Officer Late Notification</h2>
        
        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; border-left: 4px solid #d9534f;">
          <p><strong>Officer:</strong> ${officerName}</p>
          <p><strong>Phone Number:</strong> ${phoneNumber}</p>
          <p><strong>Site:</strong> ${siteName}</p>
          <p><strong>Scheduled Shift Start:</strong> ${startTime.format(
      "dddd, MMMM D, YYYY"
    )} at ${startTime.format("h:mm A")} (Pacific Time)</p>
          <p><strong>Current Time:</strong> ${nowCA.format(
      "h:mm A"
    )} (Pacific Time)</p>
          <p><strong>Status:</strong> <span style="color: #d9534f; font-weight: bold;">NOT CLOCKED IN</span></p>
        </div>

        <div style="margin-top: 20px; padding: 15px; background-color: #fff3cd; border-radius: 5px;">
          <p style="margin: 0; color: #856404;">
            <strong>Action Required:</strong> The officer has not clocked in for their scheduled shift. 
            Please contact the officer immediately to verify their status.
          </p>
        </div>

        <div style="margin-top: 20px; font-size: 12px; color: #6c757d;">
          <p>This is an automated notification. The system detected that the officer did not clock in within 10 minutes of their scheduled start time.</p>
        </div>
      </div>
    `;

    await createNotification({
      title: `Officer Late for Shift`,
      message: `${officerName} is late for shift at ${siteName} scheduled at ${startTime.format(
        "h:mm A"
      )}.`,
      type: "late_officer",
      officerId,
      siteId,
    });

    await emailService.sendEmail(["dar@securitybasegroup.com"], subject, html);
  } catch (error) {
    console.error("Error sending late officer notification:", error);
  }
}

const sendOfficerDocumentCheckReminder = async () => {
  const today = moment().startOf("day");

  const officers = await Officer.find({});

  const officersToRemind = officers.filter((o) => {
    if (!o.createdAt) return false;

    const created = moment(o.createdAt).startOf("day");
    const diffDays = today.diff(created, "days");

    return diffDays >= 90 && diffDays % 90 === 2;
  });

  if (!officersToRemind.length) {
    return;
  }

  const admins = await Officer.find({ role: "admin" }).select("emailAddress");

  const adminEmails = admins.map((a) => a.emailAddress);

  const officerList = officersToRemind
    .map((o) => {
      return `${o.firstName} ${o.lastName} (Employee Number: ${o.employeeNumber})`;
    })
    .join("<br>");

  const subject = "Recurring Officer Document Check Reminder";
  const html = `
    <p>Hello Admin,</p>
    <p>The following officers have reached a 90-day documentation review cycle:</p>
    <p>${officerList}</p>
    <p>Please review their documents as per the scheduled maintenance cycle.</p>
  `;

  try {
    await createNotification({
      title: "90-Day Officer Document Review Required",
      message: `The following officers require document review`,
      type: "officer_document_cycle",
    });

    await emailService.sendEmail(adminEmails, subject, html);
  } catch (error) {
    throw error;
  }
};

cron.schedule("0 9 * * *", async () => {
  try {
    await sendExpiryReminders(true);
    await sendHRExpiryReminders(true);
    await sendSiteVisitReminders();
    await sendOfficerDocumentCheckReminder();
  } catch (err) {
    console.error("Error in combined cron execution:", err);
  }
});

async function checkLateOfficers() {
  try {
    const nowPT = moment().tz("America/Los_Angeles");

    const scheduleStartTimePT = nowPT.clone().subtract(10, "minutes");
    const windowStartPT = scheduleStartTimePT.clone().subtract(30, "seconds");
    const windowEndPT = scheduleStartTimePT.clone().add(30, "seconds");

    const isDST = nowPT.isDST();
    const utcOffsetHours = isDST ? 7 : 8;

    const windowStartUTC = windowStartPT
      .clone()
      .subtract(utcOffsetHours, "hours")
      .utc();
    const windowEndUTC = windowEndPT
      .clone()
      .subtract(utcOffsetHours, "hours")
      .utc();

    const schedules = await Schedule.aggregate([
      {
        $unwind: "$dates",
      },
      {
        $match: {
          "dates.lateNotified": false,
          "dates.startDateTime": {
            $gte: windowStartUTC.toDate(),
            $lte: windowEndUTC.toDate(),
          },
        },
      },
      {
        $lookup: {
          from: "officers",
          localField: "officerId",
          foreignField: "_id",
          as: "officer",
        },
      },
      {
        $unwind: "$officer",
      },
      {
        $lookup: {
          from: "sites",
          localField: "siteId",
          foreignField: "_id",
          as: "site",
        },
      },
      {
        $unwind: "$site",
      },
      {
        $match: {
          "officer.isActive": true,
          "site.isActive": true,
        },
      },
    ]);

    for (let sch of schedules) {
      const d = sch.dates;
      const storedUTC = moment.utc(d.startDateTime);
      const representedPT = storedUTC
        .clone()
        .add(utcOffsetHours, "hours")
        .tz("America/Los_Angeles");

      const clockInWindowStartPT = representedPT
        .clone()
        .subtract(10, "minutes");
      const clockInWindowEndPT = representedPT.clone().add(60, "minutes");

      const clockInWindowStartUTC = clockInWindowStartPT.clone().utc();
      const clockInWindowEndUTC = clockInWindowEndPT.clone().utc();

      const existingClockIn = await ClockInOut.findOne({
        userId: sch.officerId,
        clientSiteId: sch.siteId,
        inDate: {
          $gte: clockInWindowStartUTC.toDate(),
          $lte: clockInWindowEndUTC.toDate(),
        },
      });

      if (!existingClockIn) {
        const officerName = `${sch.officer.firstName} ${sch.officer.lastName}`;
        const phoneNumber = sch.officer.phoneNumber;
        const siteName = sch.site.siteName;

        await sendLateOfficerNotification(
          officerName,
          phoneNumber,
          siteName,
          representedPT,
          nowPT,
          sch.officerId,
          sch.siteId
        );

        await Schedule.updateOne(
          { _id: sch._id, "dates._id": d._id },
          { $set: { "dates.$.lateNotified": true } }
        );
      }
    }
  } catch (err) {
    console.error("Error in late check:", err);
  }
}

// let isBreakNotificationRunning = false;

// async function checkBreakNotTaken() {
//   isBreakNotificationRunning = true;

//   try {
//     const nowPT = moment().tz("America/Los_Angeles");
//     const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));

//     const minTime = nowFakeUTC.clone().add(120, "minutes").toDate();
//     const maxTime = nowFakeUTC.clone().add(121, "minutes").toDate();

//     const schedules = await Schedule.aggregate([
//       { $unwind: "$dates" },
//       {
//         $match: {
//           "dates.breakNotified": false,
//           "dates.endDateTime": { $gte: minTime, $lt: maxTime },
//         },
//       },
//       {
//         $lookup: {
//           from: "officers",
//           localField: "officerId",
//           foreignField: "_id",
//           as: "officer",
//         },
//       },
//       { $unwind: "$officer" },
//       {
//         $lookup: {
//           from: "sites",
//           localField: "siteId",
//           foreignField: "_id",
//           as: "site",
//         },
//       },
//       { $unwind: "$site" },
//       {
//         $match: {
//           "officer.isActive": true,
//           "site.isActive": true,
//         },
//       },
//     ]);

//     const breakList = [];

//     for (const sch of schedules) {
//       const d = sch.dates;

//       const updated = await Schedule.updateOne(
//         {
//           _id: sch._id,
//           "dates._id": d._id,
//           "dates.breakNotified": false,
//         },
//         {
//           $set: {
//             "dates.$.breakNotified": true,
//           },
//         }
//       );

//       if (!updated.modifiedCount) {
//         continue;
//       }

//       const activeSession = await ActiveSession.findOne({
//         userId: sch.officerId,
//         clientSiteId: sch.siteId,
//         isActive: true,
//       });

//       if (!activeSession) {
//         continue;
//       }

//       if (
//         !activeSession.clockIds ||
//         !activeSession.clockIds.length
//       ) {
//         continue;
//       }

//       const breakExists = await ClockInOut.exists({
//         _id: {
//           $in: activeSession.clockIds,
//         },
//         clockOutType: {
//           $in: [2, 3],
//         },
//       });

//       if (breakExists) {
//         continue;
//       }

//       breakList.push({
//         officerName: `${sch.officer.firstName} ${sch.officer.lastName}`,
//         phoneNumber: sch.officer.phoneNumber,
//         email: sch.officer.email,
//         siteName: sch.site.siteName,
//         shiftEnd: d.endDateTime,
//         officerId: sch.officerId,
//         siteId: sch.siteId,
//       });
//     }

//     if (breakList.length) {
//       await emailService.sendBreakNotification(
//         breakList,
//         nowPT
//       );
//     }
//   } catch (err) {
//     console.error("Break notification error:", err);
//   } finally {
//     isBreakNotificationRunning = false;
//   }
// }

let isLunchBreakNotificationRunning = false;

async function checkLunchBreakNotTaken() {
  if (isLunchBreakNotificationRunning) {
    return;
  }

  isLunchBreakNotificationRunning = true;
  try {
    const automatedEmail = await AutomatedEmailModel.findOne({ type: "lunch" });

    if (!automatedEmail || !automatedEmail.shiftHourTimings?.length) { return }

    const nowPT = moment().tz("America/Los_Angeles");
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));
    const yesterdayStart = nowFakeUTC.clone().subtract(1, "day").startOf("day").toDate();
    const todayEnd = nowFakeUTC.clone().endOf("day").toDate();

    const activeSessions = await ActiveSession.find({
      isActive: true,
      clockIds: {
        $exists: true,
        $ne: []
      }
    });

    for (const session of activeSessions) {
      const schedules = await Schedule.find({
        officerId: session.userId,
        siteId: session.clientSiteId,
        dates: {
          $elemMatch: {
            date: {
              $gte: yesterdayStart,
              $lte: todayEnd
            }
          }
        }
      }).populate("officerId").populate("siteId");

      for (const schedule of schedules) {
        if (!schedule || !schedule.officerId || !schedule.siteId) {
          continue;
        }

        const relevantDates = schedule.dates.filter(d => {
          const shiftDate = moment.utc(d.date);
          return shiftDate.isSame(nowFakeUTC, 'day') || shiftDate.isSame(nowFakeUTC.clone().subtract(1, 'day'), 'day');
        });

        for (const dateObj of relevantDates) {
          try {
            if (dateObj.lunchNotified) {
              continue;
            }

            const shiftStart = moment.utc(dateObj.startDateTime);
            const shiftEnd = moment.utc(dateObj.endDateTime);
            const shiftHours = shiftEnd.diff(shiftStart, "hours", true);
            const timing = automatedEmail.shiftHourTimings.find(item => item.shiftHour === Math.round(shiftHours));

            if (!timing) {
              continue;
            }

            const notifyAt = shiftEnd.clone().subtract(timing.sendBeforeEndShift, "hours");

            const minTime = nowFakeUTC.clone();
            const maxTime = nowFakeUTC.clone().add(1, "minute");

            if (notifyAt.isBefore(minTime) || notifyAt.isSameOrAfter(maxTime)) {
              continue;
            }

            const breakExists = await ClockInOut.exists({
              _id: { $in: session.clockIds },
              clockOutType: 2
            });

            if (breakExists) {
              continue;
            }

            if (!schedule.officerId.emailAddress?.trim()) {
              await Schedule.updateOne(
                {
                  _id: schedule._id,
                  "dates._id": dateObj._id,
                  "dates.lunchNotified": false
                },
                {
                  $set: {
                    "dates.$.lunchNotified": true
                  }
                }
              );
              continue;
            }

            const officerName = `${schedule.officerId.firstName} ${schedule.officerId.lastName}`;
            let subject = automatedEmail.subject || "";
            let content = automatedEmail.emailContent || "";
            content = content.replace("{officerName}", officerName)

            try {
              await emailService.sendEmail(
                schedule.officerId.emailAddress,
                subject,
                content
              );

              await logAutomationEmail({
                type: "lunch",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: subject,
                content: content,
                status: "success",
              });
            } catch (emailErr) {
              await logAutomationEmail({
                type: "lunch",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: subject,
                content: content,
                status: "failed",
                errorMessage: emailErr.message,
              });
            }

            await Schedule.updateOne(
              {
                _id: schedule._id,
                "dates._id": dateObj._id,
                "dates.lunchNotified": false
              },
              {
                $set: {
                  "dates.$.lunchNotified": true
                }
              }
            );
          }
          catch (err) {
            console.log("Lunch notification date error", err);
          }
        }
      }
    }
  }
  catch (err) {
    console.log("Break notification error", err);
  }
  finally {
    isLunchBreakNotificationRunning = false;
  }
}

let isBreakNotificationRunning = false;
async function checkBreakNotTaken() {
  if (isBreakNotificationRunning) {
    return;
  }

  isBreakNotificationRunning = true;
  try {
    const automatedEmail = await AutomatedEmailModel.findOne({
      type: "break"
    });

    if (!automatedEmail) {
      return;
    }

    const nowPT = moment().tz("America/Los_Angeles");
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));
    const yesterdayStart = nowFakeUTC.clone().subtract(1, "day").startOf("day").toDate();
    const todayEnd = nowFakeUTC.clone().endOf("day").toDate();

    const activeSessions = await ActiveSession.find({
      isActive: true,
      clockIds: { $exists: true, $ne: [] }
    });

    for (const session of activeSessions) {
      const schedules = await Schedule.find({
        officerId: session.userId,
        siteId: session.clientSiteId,
        dates: {
          $elemMatch: {
            date: {
              $gte: yesterdayStart,
              $lte: todayEnd
            }
          }
        }
      }).populate("officerId").populate("siteId");

      for (const schedule of schedules) {
        if (!schedule || !schedule.officerId || !schedule.siteId) {
          continue;
        }

        const relevantDates = schedule.dates.filter(d => {
          const shiftDate = moment.utc(d.date);
          return shiftDate.isSame(nowFakeUTC, 'day') || shiftDate.isSame(nowFakeUTC.clone().subtract(1, 'day'), 'day');
        });

        for (const dateObj of relevantDates) {
          try {
            if (dateObj.breakNotified) {
              continue;
            }

            const shiftEnd = moment.utc(dateObj.endDateTime);
            const notifyAt = shiftEnd.clone().subtract(2, "hours");
            const minTime = nowFakeUTC.clone();
            const maxTime = nowFakeUTC.clone().add(1, "minute");

            if (notifyAt.isBefore(minTime) || notifyAt.isSameOrAfter(maxTime)
            ) {
              continue;
            }

            const breakExists =
              await ClockInOut.exists({
                _id: { $in: session.clockIds },
                clockOutType: 3
              });

            if (breakExists) {
              continue;
            }

            if (!schedule.officerId.emailAddress?.trim()) {
              await Schedule.updateOne(
                {
                  _id: schedule._id,
                  "dates._id": dateObj._id,
                  "dates.breakNotified": false
                },
                {
                  $set: {
                    "dates.$.breakNotified": true
                  }
                }
              );
              continue;
            }

            const officerName = `${schedule.officerId.firstName} ${schedule.officerId.lastName}`;
            const subject = automatedEmail.subject || "";
            let content = automatedEmail.emailContent || "";
            content = content.replace("{officerName}", officerName);

            try {
              await emailService.sendEmail(
                schedule.officerId.emailAddress,
                subject,
                content
              );

              await logAutomationEmail({
                type: "break",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: subject,
                content: content,
                status: "success",
              });
            } catch (emailErr) {
              await logAutomationEmail({
                type: "break",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: subject,
                content: content,
                status: "failed",
                errorMessage: emailErr.message,
              });
            }

            await Schedule.updateOne(
              {
                _id: schedule._id,
                "dates._id": dateObj._id,
                "dates.breakNotified": false
              },
              {
                $set: {
                  "dates.$.breakNotified": true
                }
              }
            );
          }
          catch (err) {
            console.log("Break notification date error", err);
          }
        }
      }
    }
  }
  catch (err) {
    console.log("Break notification error", err);
  }
  finally {
    isBreakNotificationRunning = false;
  }
}

async function checkClockOutMissed() {
  try {
    const nowPT = moment().tz("America/Los_Angeles");
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));

    const minTime = nowFakeUTC.clone().subtract(21, "minutes").toDate();
    const maxTime = nowFakeUTC.clone().subtract(20, "minutes").toDate();

    const schedules = await Schedule.aggregate([
      { $unwind: "$dates" },
      {
        $match: {
          "dates.clockOutNotified": false,
          "dates.endDateTime": { $gte: minTime, $lt: maxTime },
        },
      },
      { $lookup: { from: "officers", localField: "officerId", foreignField: "_id", as: "officer" } },
      { $unwind: "$officer" },
      { $lookup: { from: "sites", localField: "siteId", foreignField: "_id", as: "site" } },
      { $unwind: "$site" },
      {
        $match: {
          "officer.isActive": true,
          "site.isActive": true,
        },
      },
    ]);

    const clockOutList = [];

    for (let sch of schedules) {
      const d = sch.dates;

      const activeSession = await ActiveSession.findOne({
        userId: sch.officerId,
        clientSiteId: sch.siteId,
        isActive: true,
      });

      if (!activeSession) continue;

      clockOutList.push({
        officerName: `${sch.officer.firstName} ${sch.officer.lastName}`,
        phoneNumber: sch.officer.phoneNumber,
        siteName: sch.site.siteName,
        shiftEnd: d.endDateTime,
        officerId: sch.officerId,
        siteId: sch.siteId,
        scheduleId: sch._id,
        dateId: d._id,
      });
    }

    if (clockOutList.length) {
      await emailService.sendClockOutMissedNotification(clockOutList, nowPT);

      await Promise.all(
        clockOutList.map((item) =>
          Schedule.updateOne(
            { _id: item.scheduleId, "dates._id": item.dateId },
            { $set: { "dates.$.clockOutNotified": true } }
          )
        )
      );
    }
  } catch (err) {
    console.error("Clock-out notification error:", err);
  }
}

const checkClockOutReminderToOfficer = async () => {
  try {
    const nowPT = moment().tz("America/Los_Angeles");
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));

    const minTime = nowFakeUTC.clone().subtract(5, "minutes").toDate();
    const maxTime = nowFakeUTC.toDate();

    const activeSessions = await ActiveSession.find({ isActive: true });
    if (!activeSessions.length) return;

    const officerIds = activeSessions.map((s) => s.userId);

    const schedules = await Schedule.aggregate([
      { $unwind: "$dates" },
      {
        $match: {
          officerId: { $in: officerIds },
          "dates.endDateTime": {
            $gte: minTime,
            $lt: maxTime,
          },

          $or: [
            { "dates.clockOutNotifiedToOfficer": false },
            { "dates.clockOutNotifiedToOfficer": { $exists: false } },
          ],
        },
      },
    ]);

    for (const sch of schedules) {
      const session = activeSessions.find(
        (s) => s.userId.toString() === sch.officerId.toString()
      );

      if (!session) continue;

      await emailService.sendClockOutReminderToOfficer(
        sch.officerId,
        sch.siteId,
        sch.dates.endDateTime
      );

      await Schedule.updateOne(
        { _id: sch._id, "dates._id": sch.dates._id },
        {
          $set: {
            "dates.$.clockOutNotifiedToOfficer": true,
          },
        }
      );
    }
  } catch (err) {
    console.error("Cron Error:", err);
  }
};

const SITE_TZ = "America/Los_Angeles";
const AUTO_CLOCK_OUT_OFFICER_ID = process.env.AUTO_CLOCK_OUT_OFFICER_ID?.trim();

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const getVacationCoverageWeeks = (vacation, schedule) => {
  const startDate = moment.utc(vacation.startDate, moment.ISO_8601, true);
  const endDate = moment.utc(vacation.endDate || vacation.startDate, moment.ISO_8601, true);

  if (!startDate.isValid() || !endDate.isValid() || endDate.isBefore(startDate, "day")) {
    return [];
  }

  const vacationStart = startDate.clone().startOf("day");
  const vacationEnd = endDate.clone().endOf("day");
  const weekStarts = new Map();

  for (const shift of schedule.dates || []) {
    if (!shift.startDateTime || !shift.endDateTime) {
      continue;
    }

    const shiftStart = moment.utc(shift.startDateTime);
    const shiftEnd = moment.utc(shift.endDateTime);

    if (
      !shiftStart.isValid() ||
      !shiftEnd.isValid() ||
      !shiftEnd.isAfter(shiftStart) ||
      !shiftStart.isBefore(vacationEnd) ||
      !shiftEnd.isAfter(vacationStart)
    ) {
      continue;
    }

    const firstShiftDay = moment.max(shiftStart.clone().startOf("day"), vacationStart);
    const lastShiftDay = moment.min(
      shiftEnd.clone().subtract(1, "millisecond").startOf("day"),
      vacationEnd
    );

    for (
      let day = firstShiftDay.clone();
      day.isSameOrBefore(lastShiftDay, "day");
      day.add(1, "day")
    ) {
      const weekStart = day.clone().startOf("isoWeek");
      weekStarts.set(weekStart.format("YYYY-MM-DD"), weekStart);
    }
  }

  return [...weekStarts.values()];
};

const getOfficerScheduledMinutesByWeek = (schedules, weekStarts) => {
  const minutesByWeek = new Map(
    weekStarts.map((weekStart) => [weekStart.format("YYYY-MM-DD"), 0])
  );

  for (const schedule of schedules) {
    if (schedule.status === false) {
      continue;
    }

    for (const shift of schedule.dates || []) {
      if (!shift.startDateTime || !shift.endDateTime) {
        continue;
      }

      const shiftStart = moment.utc(shift.startDateTime);
      const shiftEnd = moment.utc(shift.endDateTime);

      if (
        !shiftStart.isValid() ||
        !shiftEnd.isValid() ||
        !shiftEnd.isAfter(shiftStart)
      ) {
        continue;
      }

      for (const weekStart of weekStarts) {
        const weekEnd = weekStart.clone().add(1, "week");
        const overlapStart = moment.max(shiftStart, weekStart);
        const overlapEnd = moment.min(shiftEnd, weekEnd);

        if (overlapEnd.isAfter(overlapStart)) {
          const key = weekStart.format("YYYY-MM-DD");
          minutesByWeek.set(
            key,
            minutesByWeek.get(key) + overlapEnd.diff(overlapStart, "minutes")
          );
        }
      }
    }
  }

  return minutesByWeek;
};

const getVacationScheduledMinutesByWeek = (vacation, schedule, weekStarts) => {
  const minutesByWeek = new Map(
    weekStarts.map((weekStart) => [weekStart.format("YYYY-MM-DD"), 0])
  );
  const vacationStart = moment.utc(vacation.startDate).startOf("day");
  const vacationEnd = moment
    .utc(vacation.endDate || vacation.startDate)
    .endOf("day");

  if (
    !vacationStart.isValid() ||
    !vacationEnd.isValid() ||
    vacationEnd.isBefore(vacationStart)
  ) {
    return minutesByWeek;
  }

  for (const shift of schedule.dates || []) {
    if (!shift.startDateTime || !shift.endDateTime) {
      continue;
    }

    const shiftStart = moment.utc(shift.startDateTime);
    const shiftEnd = moment.utc(shift.endDateTime);

    if (
      !shiftStart.isValid() ||
      !shiftEnd.isValid() ||
      !shiftEnd.isAfter(shiftStart)
    ) {
      continue;
    }

    for (const weekStart of weekStarts) {
      const weekEnd = weekStart.clone().add(1, "week");
      const overlapStart = moment.max(shiftStart, vacationStart, weekStart);
      const overlapEnd = moment.min(shiftEnd, vacationEnd, weekEnd);

      if (overlapEnd.isAfter(overlapStart)) {
        const key = weekStart.format("YYYY-MM-DD");
        minutesByWeek.set(
          key,
          minutesByWeek.get(key) + overlapEnd.diff(overlapStart, "minutes")
        );
      }
    }
  }

  return minutesByWeek;
};

const getVacationScheduledDateKeys = (vacation, schedule) => {
  const dateKeys = new Set();
  const vacationStart = moment.utc(vacation.startDate).startOf("day");
  const vacationEnd = moment
    .utc(vacation.endDate || vacation.startDate)
    .endOf("day");

  if (
    !vacationStart.isValid() ||
    !vacationEnd.isValid() ||
    vacationEnd.isBefore(vacationStart)
  ) {
    return dateKeys;
  }

  for (const shift of schedule.dates || []) {
    if (!shift.startDateTime || !shift.endDateTime) {
      continue;
    }

    const shiftStart = moment.utc(shift.startDateTime);
    const shiftEnd = moment.utc(shift.endDateTime);

    if (
      !shiftStart.isValid() ||
      !shiftEnd.isValid() ||
      !shiftEnd.isAfter(shiftStart)
    ) {
      continue;
    }

    const firstShiftDay = moment.max(
      shiftStart.clone().startOf("day"),
      vacationStart
    );
    const lastShiftDay = moment.min(
      shiftEnd.clone().subtract(1, "millisecond").startOf("day"),
      vacationEnd
    );

    for (
      let day = firstShiftDay.clone();
      day.isSameOrBefore(lastShiftDay, "day");
      day.add(1, "day")
    ) {
      dateKeys.add(day.format("YYYY-MM-DD"));
    }
  }

  return dateKeys;
};

const hasEightHourShiftOnDates = (schedules, dateKeys) => {
  for (const schedule of schedules) {
    for (const shift of schedule.dates || []) {
      if (!shift.startDateTime || !shift.endDateTime) {
        continue;
      }

      const shiftStart = moment.utc(shift.startDateTime);
      const shiftEnd = moment.utc(shift.endDateTime);

      if (
        !shiftStart.isValid() ||
        !shiftEnd.isValid() ||
        !shiftEnd.isAfter(shiftStart) ||
        shiftEnd.diff(shiftStart, "minutes") < 8 * 60
      ) {
        continue;
      }

      const lastShiftDay = shiftEnd.clone().subtract(1, "millisecond").startOf("day");
      for (
        let day = shiftStart.clone().startOf("day");
        day.isSameOrBefore(lastShiftDay, "day");
        day.add(1, "day")
      ) {
        if (dateKeys.has(day.format("YYYY-MM-DD"))) {
          return true;
        }
      }
    }
  }

  return false;
};

let isVacationCoverageEmailRunning = false;

async function sendVacationCoverageEmails() {
  if (isVacationCoverageEmailRunning) {
    return;
  }

  isVacationCoverageEmailRunning = true;

  try {
    const todayLa = moment().tz(SITE_TZ);
    const todayDate = todayLa.format("YYYY-MM-DD");
    const fourteenDaysFromToday = todayLa
      .clone()
      .add(14, "days")
      .format("YYYY-MM-DD");
    const vacations = await Vacation.find({
      isDeleted: { $ne: true },
      startDate: {
        $gte: todayDate,
        $lt: fourteenDaysFromToday,
      },
    });

    for (const vacation of vacations) {
      const vacationingOfficer = await Officer.findById(vacation.userId)
        .select("firstName lastName isArmed");

      if (!vacationingOfficer) {
        console.error(
          `Vacation coverage email skipped: officer ${vacation.userId} not found for vacation ${vacation._id}.`
        );
        continue;
      }

      const weekStarts = new Map();
      const siteSchedules = new Map();
      const officerSchedules = await Schedule.find({
        officerId: vacation.userId,
        status: { $ne: false },
      }).select("siteId dates");

      for (const schedule of officerSchedules) {
        const affectedWeeks = getVacationCoverageWeeks(vacation, schedule);
        if (!affectedWeeks.length || !schedule.siteId) {
          continue;
        }

        const siteId = schedule.siteId.toString();
        const vacationMinutesByWeek = getVacationScheduledMinutesByWeek(
          vacation,
          schedule,
          affectedWeeks
        );
        const vacationDateKeys = getVacationScheduledDateKeys(vacation, schedule);
        if (!siteSchedules.has(siteId)) {
          siteSchedules.set(siteId, {
            siteId: schedule.siteId,
            weekStarts: new Map(),
            vacationMinutesByWeek: new Map(),
            vacationDateKeys: new Set(),
          });
        }

        const siteVacationDateKeys = siteSchedules.get(siteId).vacationDateKeys;
        for (const dateKey of vacationDateKeys) {
          siteVacationDateKeys.add(dateKey);
        }

        for (const weekStart of affectedWeeks) {
          const weekKey = weekStart.format("YYYY-MM-DD");
          weekStarts.set(weekKey, weekStart);
          siteSchedules
            .get(siteId)
            .weekStarts.set(weekStart.format("YYYY-MM-DD"), weekStart);
          const siteVacationMinutesByWeek = siteSchedules
            .get(siteId)
            .vacationMinutesByWeek;
          siteVacationMinutesByWeek.set(
            weekKey,
            (siteVacationMinutesByWeek.get(weekKey) || 0) +
              vacationMinutesByWeek.get(weekKey)
          );
        }
      }

      if (!siteSchedules.size || !weekStarts.size) {
        continue;
      }

      const relevantWeekStarts = [...weekStarts.values()];
      const earliestWeekStart = relevantWeekStarts.reduce((earliest, weekStart) =>
        weekStart.isBefore(earliest) ? weekStart : earliest
      );
      const latestWeekEnd = relevantWeekStarts.reduce((latest, weekStart) => {
        const weekEnd = weekStart.clone().add(1, "week");
        return weekEnd.isAfter(latest) ? weekEnd : latest;
      }, earliestWeekStart.clone().add(1, "week"));
      const candidateOfficers = await Officer.find({
        _id: { $ne: vacationingOfficer._id },
        role: "officer",
        isActive: true,
        isArmed: Boolean(vacationingOfficer.isArmed),
        emailAddress: { $exists: true, $nin: ["", null] },
      }).select("firstName lastName emailAddress");

      if (!candidateOfficers.length) {
        continue;
      }

      const candidateIds = candidateOfficers.map((officer) => officer._id);
      const candidateSchedules = await Schedule.find({
        officerId: { $in: candidateIds },
        status: { $ne: false },
        "dates.startDateTime": { $lt: latestWeekEnd.toDate() },
        "dates.endDateTime": { $gt: earliestWeekStart.toDate() },
      }).select("officerId status dates");
      const schedulesByOfficer = new Map();

      for (const schedule of candidateSchedules) {
        const officerId = schedule.officerId.toString();
        if (!schedulesByOfficer.has(officerId)) {
          schedulesByOfficer.set(officerId, []);
        }
        schedulesByOfficer.get(officerId).push(schedule);
      }

      const vacationDateLabel = moment.utc(vacation.startDate).format("MMMM D, YYYY");
      const vacationEndLabel = moment
        .utc(vacation.endDate || vacation.startDate)
        .format("MMMM D, YYYY");
      const officerName = `${vacationingOfficer.firstName || ""} ${vacationingOfficer.lastName || ""}`.trim() || "An officer";
      const subject = `Open shift coverage: ${officerName}'s vacation`;

      for (const [siteId, siteSchedule] of siteSchedules) {
        const site = await Site.findById(siteSchedule.siteId).select("siteName blockedOfficers");
        if (!site) {
          console.error(
            `Vacation coverage email skipped: site ${siteId} not found for vacation ${vacation._id}.`
          );
          continue;
        }

        const blockedOfficerIds = new Set(
          (site.blockedOfficers || []).map((officerId) => officerId.toString())
        );
        const siteWeekStarts = [...siteSchedule.weekStarts.values()];

        for (const candidate of candidateOfficers) {
          const candidateId = candidate._id.toString();
          if (blockedOfficerIds.has(candidateId)) {
            continue;
          }

          if (
            hasEightHourShiftOnDates(
              schedulesByOfficer.get(candidateId) || [],
              siteSchedule.vacationDateKeys
            )
          ) {
            continue;
          }

          const scheduledMinutes = getOfficerScheduledMinutesByWeek(
            schedulesByOfficer.get(candidateId) || [],
            siteWeekStarts
          );
          const isWithinWeeklyLimit = [...scheduledMinutes.entries()].some(
            ([weekKey, minutes]) =>
              minutes + siteSchedule.vacationMinutesByWeek.get(weekKey) <= 40 * 60
          );
          if (!isWithinWeeklyLimit) {
            continue;
          }

          const alreadySent = await AutomationEmailLogModel.exists({
            type: "vacation-coverage",
            vacationId: vacation._id,
            officerId: candidate._id,
            siteId: site._id,
            status: "success",
          });
          if (alreadySent) {
            continue;
          }

          const html = `
            <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
              <h2>Open shift coverage opportunity</h2>
              <p>${escapeHtml(officerName)} has a vacation scheduled ${escapeHtml(vacationDateLabel)}${vacationEndLabel !== vacationDateLabel ? ` through ${escapeHtml(vacationEndLabel)}` : ""}.</p>
              <p>There may be an available shift at <strong>${escapeHtml(site.siteName || "the site")}</strong>. If you are interested, you can approve this request yourself.</p>
              <p style="text-align: center; margin: 24px 0;">
                <a href="https://officer-panel.vercel.app/dashboard/vacation-coverage?id=${encodeURIComponent(vacation._id.toString())}" style="display: inline-block; padding: 12px 24px; background-color: #1f5f8b; color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">View Vacation Request</a>
              </p>
            </div>
          `;
          let status = "success";
          let errorMessage = null;

          try {
            await emailService.sendEmail(candidate.emailAddress, subject, html);
          } catch (error) {
            status = "failed";
            errorMessage = error.message;
            console.error(
              `Vacation coverage email failed for officer ${candidateId}, site ${siteId}, vacation ${vacation._id}:`,
              error
            );
          }

          try {
            await AutomationEmailLogModel.create({
              type: "vacation-coverage",
              vacationId: vacation._id,
              recipient: candidate.emailAddress,
              officerId: candidate._id,
              siteId: site._id,
              subject,
              content: html,
              status,
              errorMessage,
            });
          } catch (error) {
            console.error(
              `Could not save vacation coverage email log for officer ${candidateId}, site ${siteId}, vacation ${vacation._id}:`,
              error
            );
          }
        }
      }
    }
  } catch (error) {
    console.error("Vacation coverage email cron error:", error);
  } finally {
    isVacationCoverageEmailRunning = false;
  }
}

// cron.schedule("*/15 * * * *", sendVacationCoverageEmails, {
//   timezone: SITE_TZ,
// });

let isAutoShiftEndRunning = false;

let isConfiguredOfficerClockOutRunning = false;

async function autoClockOutConfiguredOfficer() {
  if (isConfiguredOfficerClockOutRunning) {
    return;
  }

  isConfiguredOfficerClockOutRunning = true;

  try {
    const outUtc = new Date();
    const outLocal = moment(outUtc).tz(SITE_TZ);
    const activeSessions = await ActiveSession.find({
      userId: AUTO_CLOCK_OUT_OFFICER_ID,
      isActive: true,
    });

    for (const activeSession of activeSessions) {
      const sessionClockIds = activeSession.clockIds || [];
      let currentShift = activeSession.clockInOutId
        ? await ClockInOut.findOne({
          _id: activeSession.clockInOutId,
          userId: AUTO_CLOCK_OUT_OFFICER_ID,
          isComplete: { $ne: true },
        })
        : null;

      if (!currentShift && sessionClockIds.length) {
        currentShift = await ClockInOut.findOne({
          _id: { $in: sessionClockIds },
          userId: AUTO_CLOCK_OUT_OFFICER_ID,
          isComplete: { $ne: true },
        }).sort({ inDate: -1 });
      }

      if (!currentShift) {
        const completedShift = sessionClockIds.length
          ? await ClockInOut.findOne({
            _id: { $in: sessionClockIds },
            userId: AUTO_CLOCK_OUT_OFFICER_ID,
            isComplete: true,
            clockOutType: 1,
          }).sort({ outDate: -1 })
          : null;

        if (completedShift) {
          const timeSheet = await createOrUpdateTimeSheet({
            userId: completedShift.userId,
            clientSiteId: completedShift.clientSiteId,
            endClock: completedShift,
          });

          if (!timeSheet) {
            console.error(
              `Could not create timesheet for completed clock-out ${completedShift._id}.`
            );
            continue;
          }

          activeSession.isActive = false;
          activeSession.lastClockType = "end-shift";
          activeSession.lastActivity = outUtc;
          await activeSession.save();
          continue;
        }

        console.warn(
          `Auto clock-out skipped for active session ${activeSession._id}: no incomplete clock entry found.`
        );
        continue;
      }

      const minutesBetween = currentShift.inDate
        ? Math.max(0, Math.floor((outUtc - currentShift.inDate) / 60000))
        : 0;

      currentShift.outDate = outUtc;
      currentShift.outDateLocal = outLocal.format();
      currentShift.isComplete = true;
      currentShift.clockOutType = 1;
      currentShift.minutesBetween = minutesBetween;
      currentShift.hoursBetween =
        formatHoursAndMinutesByMinutes(minutesBetween);
      currentShift.comment =
        "Automatically clocked out by system at 4:00 PM Los Angeles time.";
      await currentShift.save();

      if (
        !sessionClockIds.some(
          (clockId) => clockId.toString() === currentShift._id.toString()
        )
      ) {
        activeSession.clockIds = sessionClockIds;
        activeSession.clockIds.push(currentShift._id);
      }
      activeSession.lastActivity = outUtc;
      await activeSession.save();

      const timeSheet = await createOrUpdateTimeSheet({
        userId: currentShift.userId,
        clientSiteId: currentShift.clientSiteId,
        endClock: currentShift,
      });

      if (!timeSheet) {
        console.error(
          `Could not create timesheet for auto clock-out ${currentShift._id}.`
        );
        continue;
      }

      activeSession.isActive = false;
      activeSession.lastClockType = "end-shift";
      activeSession.lastActivity = outUtc;
      await activeSession.save();

      try {
        await Schedule.updateOne(
          {
            officerId: currentShift.userId,
            siteId: currentShift.clientSiteId,
            "dates.startDateTime": { $lte: outUtc },
            "dates.endDateTime": { $gte: outUtc },
          },
          {
            $set: {
              "dates.$.clockOutNotified": true,
            },
          }
        );
      } catch (error) {
        console.error("Error updating schedule after auto clock-out:", error);
      }

      console.log(
        `Automatically clocked out configured officer ${AUTO_CLOCK_OUT_OFFICER_ID} at ${outLocal.format()}.`
      );
    }
  } catch (error) {
    console.error("Configured officer auto clock-out error:", error);
  } finally {
    isConfiguredOfficerClockOutRunning = false;
  }
}

if (
  AUTO_CLOCK_OUT_OFFICER_ID &&
  /^[a-f\d]{24}$/i.test(AUTO_CLOCK_OUT_OFFICER_ID)
) {
  cron.schedule(
    "0 16 * * *",
    autoClockOutConfiguredOfficer,
    { timezone: SITE_TZ }
  );
} else if (AUTO_CLOCK_OUT_OFFICER_ID) {
  console.error(
    "Auto clock-out cron not scheduled: AUTO_CLOCK_OUT_OFFICER_ID must be a valid officer ObjectId."
  );
} else {
  console.warn(
    "Auto clock-out cron not scheduled: set AUTO_CLOCK_OUT_OFFICER_ID to the officer's ObjectId."
  );
}

async function autoEndOutgoingOfficerShift() {
  if (isAutoShiftEndRunning) {
    return;
  }

  isAutoShiftEndRunning = true;

  try {
    const nowPT = moment().tz(SITE_TZ);
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));

    const replacementEntries = await ClockInOut.find({
      outgoingOfficerId: {
        $ne: null,
      },
      isComplete: false,
    });

    for (const entry of replacementEntries) {
      const outgoingSession =
        await ActiveSession.findOne({
          userId: entry.outgoingOfficerId,
          clientSiteId: entry.clientSiteId,
          isActive: true,
        });

      if (!outgoingSession) {
        continue;
      }

      if (
        !outgoingSession.clockIds ||
        !outgoingSession.clockIds.length
      ) {
        continue;
      }

      const outgoingShift = await ClockInOut.findById(
        outgoingSession.clockIds[0]
      );

      if (!outgoingShift) {
        continue;
      }

      if (outgoingShift.isComplete) {
        continue;
      }

      const shiftFakeUTC = moment.utc(moment(outgoingShift.inDateLocal).tz(SITE_TZ).format("YYYY-MM-DDTHH:mm:ss")).toDate();
      const shiftStartFakeUTC = moment.utc(moment(outgoingShift.inDateLocal).tz(SITE_TZ).add(10, "minutes").format("YYYY-MM-DDTHH:mm:ss")).toDate();

      const schedule = await Schedule.aggregate([
        {
          $match: {
            officerId: outgoingShift.userId,
            siteId: outgoingShift.clientSiteId,
          },
        },
        {
          $unwind: "$dates",
        },
        {
          $match: {
            "dates.startDateTime": {
              $lte: shiftStartFakeUTC,
            },
            "dates.endDateTime": {
              $gte: shiftFakeUTC,
              $lte: nowFakeUTC.toDate(),
            }
          },
        },
      ]);

      if (!schedule.length) {
        continue;
      }

      const outUtc = new Date();

      const outLocal = moment(outUtc).tz(SITE_TZ);
      const minutesBetween = Math.floor((outUtc - outgoingShift.inDate) / 60000);
      const hoursBetween = formatHoursAndMinutesByMinutes(minutesBetween);

      outgoingShift.outDate = outUtc;
      outgoingShift.outDateLocal = outLocal.format();
      outgoingShift.isComplete = true;
      outgoingShift.clockOutType = 1;
      outgoingShift.minutesBetween = minutesBetween;
      outgoingShift.hoursBetween = hoursBetween;
      outgoingShift.comment = "Shift auto-ended by system because replacement officer clocked in.";
      await outgoingShift.save();

      await ActiveSession.updateOne(
        {
          _id: outgoingSession._id,
        },
        {
          $set: {
            isActive: false,
            lastActivity: new Date(),
            lastClockType: "end-shift",
          },
          $addToSet: {
            clockIds: outgoingShift._id,
          },
        }
      );

      let firstClockEntry = null;

      if (
        outgoingSession.clockIds &&
        outgoingSession.clockIds.length
      ) {
        firstClockEntry = await ClockInOut.findById(
          outgoingSession.clockIds[0]
        );
      }

      if (!firstClockEntry) {
        firstClockEntry = outgoingShift;
      }

      const timesheetClockIds = [...outgoingSession.clockIds];
      if (!timesheetClockIds.some((id) => id.toString() === outgoingShift._id.toString())) {
        timesheetClockIds.push(outgoingShift._id);
      }

      const totalMinutes = await calculateTotalMinutes(
        outgoingShift.clientSiteId,
        firstClockEntry,
        outgoingShift,
        timesheetClockIds
      );

      const totalHours = formatHoursAndMinutesByMinutes(totalMinutes);

      await TimeSheet.create({
        userId: outgoingShift.userId,
        clientSiteId: outgoingShift.clientSiteId,
        clockInOutId: outgoingShift._id,
        startDateTime: firstClockEntry.inDateLocal,
        endDateTime: outgoingShift.outDateLocal,
        totalHours,
        clockIds: timesheetClockIds,
      });

      console.log(
        `Auto-ended outgoing officer shift: ${outgoingShift.userId}`
      );
    }
  } catch (err) {
    console.error("Auto outgoing shift end error:", err);
  } finally {
    isAutoShiftEndRunning = false;
  }
}

let isHourlyReportNotificationRunning = false;

async function checkHourlyReportNotSubmitted() {
  if (isHourlyReportNotificationRunning) {
    return;
  }

  isHourlyReportNotificationRunning = true;

  try {
    const automatedEmail = await AutomatedEmailModel.findOne({
      type: "hourly-report",
    });

    if (!automatedEmail) {
      return;
    }

    const nowPT = moment().tz("America/Los_Angeles");
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));
    const yesterdayStart = nowFakeUTC.clone().subtract(1, "day").startOf("day").toDate();
    const todayEnd = nowFakeUTC.clone().endOf("day").toDate();

    const activeSessions = await ActiveSession.find({
      isActive: true,
    });

    for (const session of activeSessions) {
      const schedules = await Schedule.find({
        officerId: session.userId,
        siteId: session.clientSiteId,
        dates: {
          $elemMatch: {
            date: {
              $gte: yesterdayStart,
              $lte: todayEnd
            }
          }
        }
      }).populate("officerId").populate("siteId");

      for (const schedule of schedules) {
        if (!schedule || !schedule.officerId || !schedule.siteId) {
          continue;
        }

        const relevantDates = schedule.dates.filter(d => {
          const shiftDate = moment.utc(d.date);
          return shiftDate.isSame(nowFakeUTC, 'day') || shiftDate.isSame(nowFakeUTC.clone().subtract(1, 'day'), 'day');
        });

        for (const dateObj of relevantDates) {
          try {
            if (dateObj.hourlyReportNotified) {
              continue;
            }

            const shiftEnd = moment.utc(dateObj.endDateTime);
            const notifyAt = shiftEnd.clone().subtract(1, "hour");

            if (
              notifyAt.isBefore(nowFakeUTC) ||
              notifyAt.isSameOrAfter(nowFakeUTC.clone().add(1, "minute"))
            ) {
              continue;
            }

            // Convert shift boundaries to true UTC to query database efficiently
            const startLocalStr = moment.utc(dateObj.startDateTime).format("YYYY-MM-DD HH:mm:ss");
            const startTrueUTC = moment.tz(startLocalStr, "America/Los_Angeles").utc().toDate();

            const endLocalStr = moment.utc(dateObj.endDateTime).format("YYYY-MM-DD HH:mm:ss");
            const endTrueUTC = moment.tz(endLocalStr, "America/Los_Angeles").utc().toDate();

            const reportExists = await HourlyReport.exists({
              userId: session.userId,
              createdAt: {
                $gte: startTrueUTC,
                $lte: endTrueUTC
              }
            });

            if (reportExists) {
              continue;
            }

            if (!schedule.officerId.emailAddress?.trim()) {
              await Schedule.updateOne(
                {
                  _id: schedule._id,
                  "dates._id": dateObj._id,
                },
                {
                  $set: {
                    "dates.$.hourlyReportNotified": true,
                  },
                }
              );
              continue;
            }

            const officerName = `${schedule.officerId.firstName} ${schedule.officerId.lastName}`;
            let content = automatedEmail.emailContent || "";
            content = content.replace("{officerName}", officerName);

            try {
              await emailService.sendEmail(
                schedule.officerId.emailAddress,
                automatedEmail.subject || "",
                content
              );

              await logAutomationEmail({
                type: "hourly-report",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: automatedEmail.subject || "",
                content: content,
                status: "success",
              });
            } catch (emailErr) {
              await logAutomationEmail({
                type: "hourly-report",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: automatedEmail.subject || "",
                content: content,
                status: "failed",
                errorMessage: emailErr.message,
              });
            }

            await Schedule.updateOne(
              {
                _id: schedule._id,
                "dates._id": dateObj._id,
              },
              {
                $set: {
                  "dates.$.hourlyReportNotified": true,
                },
              }
            );
          } catch (err) {
            console.log("Hourly report notification error", err);
          }
        }
      }
    }
  } catch (err) {
    console.log(err);
  } finally {
    isHourlyReportNotificationRunning = false;
  }
}

let isDarReportNotificationRunning = false;

async function checkDARReportNotSubmitted() {
  if (isDarReportNotificationRunning) {
    return;
  }
  isDarReportNotificationRunning = true;
  try {
    const automatedEmail = await AutomatedEmailModel.findOne({
      type: "dar-report",
    });

    if (!automatedEmail) {
      return;
    }

    const nowPT = moment().tz("America/Los_Angeles");
    const nowFakeUTC = moment.utc(nowPT.format("YYYY-MM-DDTHH:mm:ss"));
    const yesterdayStart = nowFakeUTC.clone().subtract(1, "day").startOf("day").toDate();
    const todayEnd = nowFakeUTC.clone().endOf("day").toDate();

    const activeSessions = await ActiveSession.find({
      isActive: true,
    });

    for (const session of activeSessions) {
      const schedules = await Schedule.find({
        officerId: session.userId,
        siteId: session.clientSiteId,
        dates: {
          $elemMatch: {
            date: {
              $gte: yesterdayStart,
              $lte: todayEnd
            }
          }
        }
      }).populate("officerId").populate("siteId");

      for (const schedule of schedules) {
        if (!schedule || !schedule.officerId || !schedule.siteId) {
          continue;
        }

        const relevantDates = schedule.dates.filter(d => {
          const shiftDate = moment.utc(d.date);
          return shiftDate.isSame(nowFakeUTC, 'day') || shiftDate.isSame(nowFakeUTC.clone().subtract(1, 'day'), 'day');
        });

        for (const dateObj of relevantDates) {
          try {
            if (dateObj.darReportNotified) {
              continue;
            }

            const shiftEnd = moment.utc(dateObj.endDateTime);
            const notifyAt = shiftEnd.clone().subtract(1, "hour");

            if (
              notifyAt.isBefore(nowFakeUTC) ||
              notifyAt.isSameOrAfter(nowFakeUTC.clone().add(1, "minute"))
            ) {
              continue;
            }

            // Convert shift boundaries to true UTC to query database efficiently
            const startLocalStr = moment.utc(dateObj.startDateTime).format("YYYY-MM-DD HH:mm:ss");
            const startTrueUTC = moment.tz(startLocalStr, "America/Los_Angeles").utc().toDate();

            const endLocalStr = moment.utc(dateObj.endDateTime).format("YYYY-MM-DD HH:mm:ss");
            const endTrueUTC = moment.tz(endLocalStr, "America/Los_Angeles").utc().toDate();

            const reportExists = await DARReport.exists({
              userId: session.userId,
              createdAt: {
                $gte: startTrueUTC,
                $lte: endTrueUTC
              }
            });

            if (reportExists) {
              continue;
            }

            if (!schedule.officerId.emailAddress?.trim()) {
              await Schedule.updateOne(
                {
                  _id: schedule._id,
                  "dates._id": dateObj._id,
                },
                {
                  $set: {
                    "dates.$.darReportNotified": true,
                  },
                }
              );
              continue;
            }

            const officerName = `${schedule.officerId.firstName} ${schedule.officerId.lastName}`;
            let content = automatedEmail.emailContent || "";
            content = content.replace("{officerName}", officerName);

            try {
              await emailService.sendEmail(
                schedule.officerId.emailAddress,
                automatedEmail.subject || "",
                content
              );

              await logAutomationEmail({
                type: "dar-report",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: automatedEmail.subject || "",
                content: content,
                status: "success",
              });
            } catch (emailErr) {
              await logAutomationEmail({
                type: "dar-report",
                recipient: schedule.officerId.emailAddress,
                officerId: schedule.officerId._id,
                siteId: schedule.siteId._id,
                subject: automatedEmail.subject || "",
                content: content,
                status: "failed",
                errorMessage: emailErr.message,
              });
            }

            await Schedule.updateOne(
              {
                _id: schedule._id,
                "dates._id": dateObj._id,
              },
              {
                $set: {
                  "dates.$.darReportNotified": true,
                },
              }
            );
          } catch (err) {
            console.log("DAR report notification error", err);
          }
        }
      }
    }
  } catch (err) {
    console.log(err);
  } finally {
    isDarReportNotificationRunning = false;
  }
}

cron.schedule("* * * * *", async () => {
  await Promise.all([
    checkLateOfficers(),
    checkLunchBreakNotTaken(),
    checkClockOutMissed(),
    checkBreakNotTaken(),
    checkDARReportNotSubmitted(),
    checkHourlyReportNotSubmitted(),
    sendClientStartDateReminderEmails()
    //autoEndOutgoingOfficerShift(),
    //checkClockOutReminderToOfficer()
  ]);
});

async function checkUnsignedDisciplinaryActions() {
  try {
    const nowUTC = new Date();
    const before24h = new Date(nowUTC.getTime() - 24 * 60 * 60 * 1000);

    const records = await DisciplinaryAction.find({
      emailNotified: false,
      createdAt: { $lte: before24h },
      $or: [
        { "employeeSignature.name": { $exists: false } },
        { "employeeSignature.name": "" },
      ],
    }).populate("officerId");

    if (!records.length) return;

    for (let record of records) {
      await emailService.sendDisciplinaryEmail(record);

      await DisciplinaryAction.updateOne(
        { _id: record._id },
        { $set: { emailNotified: true } }
      );
    }

  } catch (err) {
    console.error("Disciplinary check error:", err);
  }
}

cron.schedule("*/15 * * * *", async () => {
  // console.log("cron ---- run");
  await checkUnsignedDisciplinaryActions();
});

async function deleteOldSessionsAndNotificationsRecords() {
  try {
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    await Notification.deleteMany({
      createdAt: { $lt: fifteenDaysAgo },
    });

    await ActiveSession.deleteMany({
      createdAt: { $lt: oneMonthAgo },
    });

    const oldReports = await HourlyReport.find({
      createdAt: { $lt: oneMonthAgo },
    });

    let allAttachments = [];

    oldReports.forEach((report) => {
      if (report.attachments?.length) {
        allAttachments.push(...report.attachments);
      }
    });

    if (allAttachments.length) {
      await deleteCloudinaryFiles(allAttachments);
    }

    await HourlyReport.deleteMany({
      createdAt: { $lt: oneMonthAgo },
    });

    const oldPhotosDocs = await OfficerPhotos.find({
      createdAt: { $lt: oneMonthAgo },
    });

    let photoAttachments = [];

    oldPhotosDocs.forEach((doc) => {
      if (doc.photos?.length) {
        photoAttachments.push(...doc.photos);
      }
    });

    if (photoAttachments.length) {
      await deleteCloudinaryFiles(photoAttachments);
    }

    await OfficerPhotos.deleteMany({
      createdAt: { $lt: oneMonthAgo },
    });
  } catch (error) {
    console.error("Error cleaning old records:", error);
  }
}

const antiHarassmentPolicyCheck = async () => {
  try {
    const threeMonthsAgo = moment().subtract(3, "months").toDate();

    const result = await Officer.updateMany(
      {
        anti_harassment_signed_date: {
          $ne: null,
          $lte: threeMonthsAgo,
        },
      },
      {
        $set: {
          anti_harassment: null,
          anti_harassment_sign: null,
          anti_harassment_signed_date: null,
        },
      }
    );
  } catch (error) {
    console.error("Anti-harassment cleanup cron error:", error);
  }
};

const zeroTolerancePolicyCheck = async () => {
  try {
    const threeMonthsAgo = moment().subtract(3, "months").toDate();

    await Officer.updateMany(
      {
        zero_tolerance_signed_date: {
          $ne: null,
          $lte: threeMonthsAgo,
        },
      },
      {
        $set: {
          zero_tolerance: null,
          zero_tolerance_sign: null,
          zero_tolerance_signed_date: null,
        },
      }
    );
  } catch (error) {
    console.error("Zero Tolerance Policy cleanup cron error:", error);
  }
};

cron.schedule("0 0 * * *", async () => {
  await deleteOldSessionsAndNotificationsRecords();
  await antiHarassmentPolicyCheck();
  await zeroTolerancePolicyCheck();
});

module.exports = {
  sendExpiryReminders,
  sendHRExpiryReminders,
  sendSiteVisitReminders,
  sendOfficerDocumentCheckReminder,
};
