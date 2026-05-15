const cron = require("node-cron");
const moment = require("moment-timezone");
const QuoteForm = require("../models/quoteFormModel");
const sendEmail = require("../services/emailService");
const { populateTemplate, QUOTE_REMINDER_TEMPLATE } = require("../services/emailTemplates");
const SITE_TZ = "America/Los_Angeles";
let isReminderRunning = false;

const SITE_TZ = "America/Los_Angeles";
let isReminderRunning = false;

async function sendQuoteReminderEmails() {
    if (isReminderRunning) {
        console.log("Reminder cron already running");
        return;
    }

    isReminderRunning = true;

    try {
        const today = moment().tz(SITE_TZ).format("YYYY-MM-DD");
        console.log("Checking reminders for:", today);

        const quoteForms = await QuoteForm.find({ reminderStatus: true });

        const filteredReminders = quoteForms.filter((item) => {
            if (!item.reminderTime) return false;
            const reminderDate = moment(item.reminderTime, "YYYY-MM-DD hh:mm A").format("YYYY-MM-DD");
            return reminderDate === today;
        });

        for (const item of filteredReminders) {
            try {
                const html = populateTemplate(QUOTE_REMINDER_TEMPLATE, item);

                await sendEmail(
                    ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                    `Follow Up Reminder - ${item.name}`,
                    html
                );

                let nextReminder = null;
                switch (item.reminderDuration) {
                    case "once":
                    case "none":
                        item.reminderStatus = false;
                        break;
                    case "everyday":
                        nextReminder = moment(item.reminderTime).add(1, "day").format("YYYY-MM-DD hh:mm A");
                        break;
                    case "once_a_week":
                        nextReminder = moment(item.reminderTime).add(1, "week").format("YYYY-MM-DD hh:mm A");
                        break;
                    case "twice_a_week":
                        nextReminder = moment(item.reminderTime).add(3, "days").format("YYYY-MM-DD hh:mm A");
                        break;
                    case "once_a_month":
                        nextReminder = moment(item.reminderTime).add(1, "month").format("YYYY-MM-DD hh:mm A");
                        break;
                    case "twice_a_month":
                        nextReminder = moment(item.reminderTime).add(15, "days").format("YYYY-MM-DD hh:mm A");
                        break;
                }
                if (nextReminder) item.reminderTime = nextReminder;
                await item.save();
            } catch (error) {
                console.log(`Error sending reminder for ${item._id}:`, error.message);
            }
        }
    } catch (error) {
        console.log("Reminder cron error:", error.message);
    } finally {
        isReminderRunning = false;
    }
}

cron.schedule("0 7 * * *", async () => {
    //await sendQuoteReminderEmails();
}, { timezone: "America/Los_Angeles" });