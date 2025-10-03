const Officer = require('../models/officersModel');
const Tool = require('../models/toolModel');
const emailService = require('./emailService');
const cron = require('node-cron');

const sendExpiryReminders = async (silent = false) => {
    try {
        const errorLog = silent ? () => { } : console.error;

        const officers = await Officer.find({
            role: "officer",
            documentDetails: { $exists: true, $ne: [] }
        });

        const admins = await Officer.find({ role: "admin" });
        const adminEmails = admins.map(admin => admin.emailAddress).filter(Boolean);

        for (const officer of officers) {
            if (!officer.emailAddress) continue;

            for (const doc of officer.documentDetails) {
                if (!doc.expiryDate) continue;

                const reminder = checkAndPrepareReminder(doc.documentName || 'Document', doc.expiryDate);

                if (reminder.sendReminder) {
                    const subject = reminder.isPostExpiry
                        ? `${reminder.docType} Expired - ${reminder.timeFrame} Ago`
                        : `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

                    const officerMessage = generateOfficerMessage(officer, reminder);
                    const adminMessage = generateAdminMessage(officer, reminder);

                    try {
                        await emailService.sendEmail(officer.emailAddress, subject, officerMessage);

                        await Promise.all(
                            adminEmails.map(email =>
                                emailService.sendEmail(email, subject, adminMessage)
                            )
                        );
                    } catch (emailError) {
                        errorLog("Email Sending Error:", emailError);
                    }
                }
            }
        }

        for (const admin of admins) {
            if (!admin.emailAddress || !admin.documentDetails) continue;

            for (const doc of admin.documentDetails) {
                if (!doc.expiryDate) continue;

                const reminder = checkAndPrepareReminder(doc.documentName || 'Document', doc.expiryDate);

                if (reminder.sendReminder) {
                    const subject = reminder.isPostExpiry
                        ? `${reminder.docType} Expired - ${reminder.timeFrame} Ago`
                        : `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;


                    const adminSelfMessage = reminder.isPostExpiry
                        ? `
<p>Dear ${admin.firstName} ${admin.lastName},</p>

<p>This is an important reminder that your <strong>${reminder.docType}</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>Please renew and update this document in the system as soon as possible to avoid any disruptions to administrative processes.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>Thank you for your immediate attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`
                        : `
<p>Dear ${admin.firstName} ${admin.lastName},</p>

<p>This is a friendly reminder that your <strong>${reminder.docType}</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To avoid any disruptions, please ensure this document is renewed and updated in the system before the expiry date.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>Thank you for your attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`;

                    try {
                        await emailService.sendEmail(admin.emailAddress, subject, adminSelfMessage);
                    } catch (emailError) {
                        errorLog("Email error:", emailError);
                    }
                }
            }
        }

        const tools = await Tool.find({ expiryDate: { $exists: true, $ne: null } });

        for (const tool of tools) {
            const reminder = checkAndPrepareReminder('Tool Subscription', tool.expiryDate);

            if (reminder.sendReminder) {
                const subject = reminder.isPostExpiry
                    ? `${tool.toolName} Expired - ${reminder.timeFrame} Ago`
                    : `${tool.toolName} Expiry Reminder - ${reminder.timeFrame} Left`;

                const adminToolMessage = reminder.isPostExpiry
                    ? `
<p>Dear Admin,</p>

<p>This is an important reminder that the subscription for <strong>${tool.toolName}</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>Please take the necessary steps to renew the subscription as soon as possible to ensure uninterrupted access to this tool.</p>

<p>If you have already completed the renewal process, kindly disregard this message.</p>

<p>Thank you for your immediate attention.</p>

<p>Regards,<br/>Security Base Group</p>
`
                    : `
<p>Dear Admin,</p>

<p>This is a friendly reminder that the subscription for <strong>${tool.toolName}</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To ensure uninterrupted access to this tool, please take the necessary steps to renew the subscription before the expiry date.</p>

<p>If you have already completed the renewal process, kindly disregard this message.</p>

<p>Thank you for your attention.</p>

<p>Regards,<br/>Security Base Group</p>
`;
                try {
                    await Promise.all(
                        adminEmails.map(email =>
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

<p>This is an important reminder that your <strong>${reminder.docType}</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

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

<p>This is a friendly reminder that your <strong>${reminder.docType}</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>. To avoid any disruptions to your role or responsibilities, please ensure this document is renewed and updated in our system before the expiry date.</p>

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

<p>Please be advised that <strong>${officer.firstName} ${officer.lastName}</strong>'s <strong>${reminder.docType}</strong> <span style="color:red;">expired on ${reminder.expiryDate.toDateString()}</span>.</p>

<p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

<p>Your prompt attention to this matter is appreciated.</p>

<p>Regards,<br/>Security Base Group</p>
`;
    } else {
        return `
<p>Dear Admin,</p>

<p>Please be advised that <strong>${officer.firstName} ${officer.lastName}</strong>'s <strong>${reminder.docType}</strong> is due to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

<p>Your prompt attention to this matter is appreciated.</p>

<p>Regards,<br/>Security Base Group</p>
`;
    }
};

cron.schedule('* 9 * * *', sendExpiryReminders);

module.exports = sendExpiryReminders;

// const Schedule = require("../models/scheduleModel");
// const ClockInOut = require("../models/clockInOutModel");

// cron.schedule("* * * * *", async () => {
//   console.log("Checking late officers...");
//   const now = new Date();
//   try {
//     const schedules = await Schedule.find({
//       "dates.startDateTime": { $lte: new Date(now.getTime() - 5 * 60000) },
//       "dates.lateNotified": false
//     });

//     for (let sch of schedules) {
//       for (let d of sch.dates) {
//         if (d.lateNotified || d.startDateTime > new Date(now.getTime() - 5 * 60000)) continue;

//         const existingClockIn = await ClockInOut.findOne({
//           userId: sch.officerId,
//           clientSiteId: sch.siteId,
//           inDate: {
//             $gte: new Date(d.startDateTime.getTime() - 10 * 60000), 
//             $lte: new Date(d.startDateTime.getTime() + 60 * 60000)
//           }
//         });

//         if (!existingClockIn) {
//           await emailService.transporter.sendMail({
//             from: process.env.EMAIL_USER,
//             to: ["mike@securitybasegroup.com", "musa@securitybasegroup.com"],
//             subject: `Officer Late Notification`,
//             text: `Officer ${sch.officerId} has not started shift scheduled at ${d.startDateTime.toLocaleString()} for site ${sch.siteId}.`
//           });

//           console.log(`Late notification sent for officer ${sch.officerId} (Date: ${d.date})`);

//           await Schedule.updateOne(
//             { _id: sch._id, "dates._id": d._id },
//             { $set: { "dates.$.lateNotified": true } }
//           );
//         }
//       }
//     }
//   } catch (err) {
//     console.error("Error in late check:", err);
//   }
// });