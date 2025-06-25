const Officer = require('../models/officersModel');
const Tool = require('../models/toolModel');
const emailService = require('./emailService');
const cron = require('node-cron');

const sendExpiryReminders = async () => {
    try {
        const officers = await Officer.find({
            $or: [
                { licenseExpiryDate: { $exists: true, $ne: null } },
                { permitExpiryDate: { $exists: true, $ne: null } },
                { cardExpiryDate: { $exists: true, $ne: null } }
            ]
        });

        const admins = await Officer.find({ role: "admin" });
        const adminEmails = admins.map(admin => admin.emailAddress).filter(Boolean);

        for (const officer of officers) {
            if (officer.role === 'admin') continue;

            const reminders = prepareReminders(officer);

            const dueReminders = reminders.filter(r => r.sendReminder);

            if (dueReminders.length > 0 && officer.emailAddress) {
                for (const reminder of dueReminders) {
                    const subject = `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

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
                        console.error("Email error:", emailError);
                    }
                }
            }
        }

        for (const admin of admins) {
            const reminders = prepareReminders(admin);

            const dueReminders = reminders.filter(r => r.sendReminder);

            if (dueReminders.length > 0 && admin.emailAddress) {
                for (const reminder of dueReminders) {
                    const subject = `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

                    const adminSelfMessage = `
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
                        console.error("Email error (Admin Self Reminder):", emailError);
                    }
                }
            }
        }

        const tools = await Tool.find({ expiryDate: { $exists: true, $ne: null } });

        for (const tool of tools) {
            const reminder = checkAndPrepareReminder('Tool Subscription', tool.expiryDate);

            if (reminder.sendReminder) {
                const subject = `${tool.toolName} Expiry Reminder - ${reminder.timeFrame} Left`;

                const adminToolMessage = `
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
                    console.error("Email error (Tool Reminder):", emailError);
                }
            }
        }

    } catch (err) {
        console.error("Error in reminder cron:", err);
    }
};

const prepareReminders = (user) => {
    const reminders = [];

    if (user.licenseExpiryDate) {
        reminders.push(checkAndPrepareReminder('Driving License', user.licenseExpiryDate));
    }
    if (user.permitExpiryDate) {
        reminders.push(checkAndPrepareReminder('Firearm Permit', user.permitExpiryDate));
    }
    if (user.cardExpiryDate) {
        reminders.push(checkAndPrepareReminder('Security Guard Card', user.cardExpiryDate));
    }

    return reminders;
};

const checkAndPrepareReminder = (docType, expiryDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);

    const oneDayBefore = new Date(expiry);
    oneDayBefore.setDate(oneDayBefore.getDate() - 1);

    const twoDaysBefore = new Date(expiry);
    twoDaysBefore.setDate(twoDaysBefore.getDate() - 2);

    let sendReminder = false;
    let timeFrame = "";

    if (isSameDay(today, oneDayBefore)) {
        sendReminder = true;
        timeFrame = "1 day";
    } else if (isSameDay(today, twoDaysBefore)) {
        sendReminder = true;
        timeFrame = "2 days";
    }

    return { docType, expiryDate, sendReminder, timeFrame };
};

const isSameDay = (date1, date2) => {
    return (
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate()
    );
};

const generateOfficerMessage = (officer, reminder) => `
<p>Dear ${officer.firstName} ${officer.lastName},</p>

<p>We hope this message finds you well.</p>

<p>This is a friendly reminder that your <strong>${reminder.docType}</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>. To avoid any disruptions to your role or responsibilities, please ensure this document is renewed and updated in our system before the expiry date.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>For any questions or assistance, please contact your administrator.</p>

<p>Thank you for your attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`;

const generateAdminMessage = (officer, reminder) => `
<p>Dear Admin,</p>

<p>Please be advised that <strong>${officer.firstName} ${officer.lastName}</strong>'s <strong>${reminder.docType}</strong> is due to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

<p>Your prompt attention to this matter is appreciated.</p>

<p>Regards,<br/>Security Base Group</p>
`;

cron.schedule('0 9 * * *', sendExpiryReminders);

module.exports = sendExpiryReminders;



// const sendExpiryReminders = async () => {
//     try {
//         const officers = await Officer.find({
//             $or: [
//                 { licenseExpiryDate: { $exists: true, $ne: null } },
//                 { permitExpiryDate: { $exists: true, $ne: null } },
//                 { cardExpiryDate: { $exists: true, $ne: null } }
//             ]
//         });

//         const admins = await Officer.find({ role: "admin" });
//         //console.log("Admins: ", admins)
//         const adminEmails = admins.map(admin => admin.emailAddress).filter(Boolean);

//         for (const officer of officers) {
//             const reminders = [];

//             if (officer.licenseExpiryDate) {
//                 reminders.push(checkAndPrepareReminder('Driving License', officer.licenseExpiryDate));
//             }
//             if (officer.permitExpiryDate) {
//                 reminders.push(checkAndPrepareReminder('Firearm Permit', officer.permitExpiryDate));
//             }
//             if (officer.cardExpiryDate) {
//                 reminders.push(checkAndPrepareReminder('Security Guard Card', officer.cardExpiryDate));
//             }

//             const dueReminders = reminders.filter(r => r.sendReminder);

//             if (dueReminders.length > 0 && officer.emailAddress) {
//                 for (const reminder of dueReminders) {
//                     const subject = `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

//  const officerMessage = `
// <p>Dear ${officer.firstName} ${officer.lastName},</p>

// <p>We hope this message finds you well.</p>

// <p>This is a friendly reminder that your <strong>${reminder.docType}</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>. To avoid any disruptions to your role or responsibilities, please ensure this document is renewed and updated in our system before the expiry date.</p>

// <p>If you have already submitted the updated document, kindly disregard this message.</p>

// <p>For any questions or assistance, please contact your administrator.</p>

// <p>Thank you for your attention to this important matter.</p>

// <p>Regards,<br/>Security Base Group</p>
// `;

//                     const adminMessage = `
// <p>Dear Admin,</p>

// <p>Please be advised that <strong>${officer.firstName} ${officer.lastName}</strong>'s <strong>${reminder.docType}</strong> is due to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

// <p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

// <p>Your prompt attention to this matter is appreciated.</p>

// <p>Regards,<br/>Security Base Group</p>
// `;

//                     try {
//                         await emailService.sendEmail(
//                             officer.emailAddress,
//                             subject,
//                             officerMessage
//                         );

//                         await Promise.all(
//                             adminEmails.map(email =>
//                                 emailService.sendEmail(email, subject, adminMessage)
//                             )
//                         );

//                     } catch (emailError) {
//                         console.error("Email error:", emailError);
//                     }
//                 }
//             }
//         }
//     } catch (err) {
//         console.error("Error in reminder cron:", err);
//     }
// };

// const checkAndPrepareReminder = (docType, expiryDate) => {
//     const today = new Date();
//     today.setHours(0, 0, 0, 0);

//     const expiry = new Date(expiryDate);
//     expiry.setHours(0, 0, 0, 0);

//     const oneDayBefore = new Date(expiry);
//     oneDayBefore.setDate(oneDayBefore.getDate() - 1);

//     const twoDaysBefore = new Date(expiry);
//     twoDaysBefore.setDate(twoDaysBefore.getDate() - 2);

//     let sendReminder = false;
//     let timeFrame = "";

//     if (isSameDay(today, oneDayBefore)) {
//         sendReminder = true;
//         timeFrame = "1 day";
//     } else if (isSameDay(today, twoDaysBefore)) {
//         sendReminder = true;
//         timeFrame = "2 days";
//     }

//     return { docType, expiryDate, sendReminder, timeFrame };
// };

// const isSameDay = (date1, date2) => {
//     return (
//         date1.getFullYear() === date2.getFullYear() &&
//         date1.getMonth() === date2.getMonth() &&
//         date1.getDate() === date2.getDate()
//     );
// };

// cron.schedule('0 9 * * *', sendExpiryReminders);

// module.exports = sendExpiryReminders;