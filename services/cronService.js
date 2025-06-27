const Officer = require('../models/officersModel');
const Tool = require('../models/toolModel');
const emailService = require('./emailService');
const cron = require('node-cron');

const sendExpiryReminders = async (silent = false) => {
    try {
        const log = silent ? () => { } : console.log;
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
                        errorLog("Email error:", emailError);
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
                        errorLog("Email error:", emailError);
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

cron.schedule('* 9 * * *', sendExpiryReminders);

module.exports = sendExpiryReminders;