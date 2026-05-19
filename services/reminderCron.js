const cron = require("node-cron");
const moment = require("moment-timezone");

const QuoteForm = require("../models/quoteFormModel");
const sendEmail = require("../services/emailService");

const {
    populateTemplate,
    QUOTE_REMINDER_TEMPLATE,
} = require("../services/emailTemplates");

const SITE_TZ = "America/Los_Angeles";

let isReminderRunning = false;

async function sendQuoteReminderEmails() {
    if (isReminderRunning) {
        console.log("Reminder cron already running");
        return;
    }

    isReminderRunning = true;

    try {
        const currentMoment = moment().tz(SITE_TZ);

        console.log(
            "Checking reminders for:",
            currentMoment.format("YYYY-MM-DD hh:mm A")
        );

        const quoteForms = await QuoteForm.find({
            reminderStatus: true,
            reminderTime: { $ne: null },
        });

        const filteredReminders = quoteForms.filter((item) => {
            if (!item.reminderTime) {
                return false;
            }

            const reminderMoment = moment.tz(
                item.reminderTime,
                "YYYY-MM-DD hh:mm A",
                SITE_TZ
            );

            console.log(
                "DB Reminder:",
                reminderMoment.format("YYYY-MM-DD hh:mm A"),
                "Current:",
                currentMoment.format("YYYY-MM-DD hh:mm A")
            );

            const shouldSend =
                reminderMoment.isSameOrBefore(currentMoment);

            if (!shouldSend) {
                return false;
            }

            const alreadySentToday =
                item.lastReminderSentAt &&
                moment(item.lastReminderSentAt)
                    .tz(SITE_TZ)
                    .format("YYYY-MM-DD") ===
                    currentMoment.format("YYYY-MM-DD");

            if (alreadySentToday) {
                console.log(
                    `Already sent today for ${item._id}`
                );
                return false;
            }

            return true;
        });

        console.log(
            "Matched reminders:",
            filteredReminders.length
        );

        for (const item of filteredReminders) {
            try {
                console.log(
                    `Sending reminder for ${item._id}`
                );

                const html = populateTemplate(
                    QUOTE_REMINDER_TEMPLATE,
                    item
                );

                await sendEmail(
                    ["vickyingenious@gmail.com"],
                    `Follow Up Reminder - ${item.name}`,
                    html
                );

                console.log(
                    `Reminder sent successfully for ${item._id}`
                );

                // save last sent time
                item.lastReminderSentAt = new Date();

                let nextReminder = null;

                switch (item.reminderDuration) {
                    case "once":
                    case "none":
                        item.reminderStatus = false;
                        break;

                    case "everyday":
                        nextReminder = moment
                            .tz(
                                item.reminderTime,
                                "YYYY-MM-DD hh:mm A",
                                SITE_TZ
                            )
                            .add(1, "day")
                            .format("YYYY-MM-DD hh:mm A");
                        break;

                    case "once_a_week":
                        nextReminder = moment
                            .tz(
                                item.reminderTime,
                                "YYYY-MM-DD hh:mm A",
                                SITE_TZ
                            )
                            .add(1, "week")
                            .format("YYYY-MM-DD hh:mm A");
                        break;

                    case "twice_a_week":
                        nextReminder = moment
                            .tz(
                                item.reminderTime,
                                "YYYY-MM-DD hh:mm A",
                                SITE_TZ
                            )
                            .add(3, "days")
                            .format("YYYY-MM-DD hh:mm A");
                        break;

                    case "once_a_month":
                        nextReminder = moment
                            .tz(
                                item.reminderTime,
                                "YYYY-MM-DD hh:mm A",
                                SITE_TZ
                            )
                            .add(1, "month")
                            .format("YYYY-MM-DD hh:mm A");
                        break;

                    case "twice_a_month":
                        nextReminder = moment
                            .tz(
                                item.reminderTime,
                                "YYYY-MM-DD hh:mm A",
                                SITE_TZ
                            )
                            .add(15, "days")
                            .format("YYYY-MM-DD hh:mm A");
                        break;
                }

                if (nextReminder) {
                    console.log(
                        `Updating next reminder to ${nextReminder}`
                    );

                    item.reminderTime = nextReminder;
                }

                await item.save();
            } catch (error) {
                console.log(
                    `Error sending reminder for ${item._id}:`,
                    error.message
                );
            }
        }
    } catch (error) {
        console.log(
            "Reminder cron error:",
            error.message
        );
    } finally {
        isReminderRunning = false;
    }
}

cron.schedule(
    "* * * * *",
    async () => {
        try {
            console.log(
                "Running quote reminder cron at",
                moment().tz(SITE_TZ).format()
            );

           // await sendQuoteReminderEmails();
        } catch (error) {
            console.log(
                "Cron execution error:",
                error.message
            );
        }
    },
    {
        timezone: SITE_TZ,
    }
);

console.log("Quote reminder cron initialized");