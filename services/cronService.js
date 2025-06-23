const Officer = require('../models/officersModel');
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

        for (const officer of officers) {
            const reminders = [];

            if (officer.licenseExpiryDate) {
                reminders.push(checkAndPrepareReminder('Driving License', officer.licenseExpiryDate));
            }

            if (officer.permitExpiryDate) {
                reminders.push(checkAndPrepareReminder('Firearm Permit', officer.permitExpiryDate));
            }

            if (officer.cardExpiryDate) {
                reminders.push(checkAndPrepareReminder('Security Guard Card', officer.cardExpiryDate));
            }

            const dueReminders = reminders.filter(r => r.sendReminder);

            if (dueReminders.length > 0) {
                const officerEmail = officer.emailAddress;
                const admin = await Officer.findOne({ role: "admin" });
                const adminEmail = admin?.emailAddress

                for (const reminder of dueReminders) {
                    const subject = `${reminder.docType} Expiry Reminder - ${reminder.timeFrame} Left`;

                    const officerMessage = `

<p>Dear ${officer.firstName} ${officer.lastName},</p>

<p>We hope this message finds you well.</p>

<p>This is a friendly reminder that your <strong>${reminder.docType}</strong> is set to expire on <strong>${reminder.expiryDate.toDateString()}</strong>. To avoid any disruptions to your role or responsibilities, please ensure this document is renewed and updated in our system before the expiry date.</p>

<p>If you have already submitted the updated document, kindly disregard this message.</p>

<p>For any questions or assistance, please contact your administrator.</p>

<p>Thank you for your attention to this important matter.</p>

<p>Regards,<br/>Security Base Group</p>
`;


                    const adminMessage = `

<p>Dear Admin,</p>

<p>Please be advised that <strong>${officer.firstName} ${officer.lastName}</strong>'s <strong>${reminder.docType}</strong> is due to expire on <strong>${reminder.expiryDate.toDateString()}</strong>.</p>

<p>To maintain compliance and avoid any operational issues, kindly ensure that the necessary steps are taken to follow up with the officer regarding the renewal of this document.</p>

<p>Your prompt attention to this matter is appreciated.</p>

<p>Regards,<br/>Security Base Group</p>
`;

                    try {
                        const officerMailInfo = await emailService.sendEmail(officerEmail, subject, officerMessage);
                        //console.log(`Reminder email sent to Officer (${officerEmail}) for ${reminder.docType}:`, officerMailInfo.response);

                        const adminMailInfo = await emailService.sendEmail(adminEmail, subject, adminMessage);
                        //console.log(`Reminder email sent to Admin (${adminEmail}) for ${reminder.docType}:`, adminMailInfo.response);
                    } catch (emailError) {
                        console.error(emailError);
                    }
                }
            }
        }
    } catch (err) {
        console.error("Error in expiry reminder cron:", err);
    }
};

const checkAndPrepareReminder = (docType, expiryDate) => {
    const today = new Date();
    const oneMonthBefore = new Date(expiryDate);
    oneMonthBefore.setMonth(oneMonthBefore.getMonth() - 1);

    const oneWeekBefore = new Date(expiryDate);
    oneWeekBefore.setDate(oneWeekBefore.getDate() - 7);

    let sendReminder = false;
    let timeFrame = "";

    if (isSameDay(today, oneMonthBefore)) {
        sendReminder = true;
        timeFrame = "1 month";
    }

    if (isSameDay(today, oneWeekBefore)) {
        sendReminder = true;
        timeFrame = "1 week";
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

cron.schedule('0 9 * * *', sendExpiryReminders);

module.exports = sendExpiryReminders;