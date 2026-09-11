const cron = require("node-cron");
const moment = require("moment-timezone");
const QuoteForm = require("../models/quoteFormModel");
const PhoneCallLead = require("../models/phoneCallLeadsModel");
const EmailEnquiryLead = require("../models/emailEnquiryLeadsModel");
const OpenEmailLeads = require("../models/openEmailsLeadsModel");
const SentEmailLeads = require("../models/sentEmailLeadsModel");
const Contractor = require("../models/contractModel");
const SecurityGuard = require("../models/securityGuardModel");
const { sendEmail } = require("../services/emailService");
const {
    populateQuoteReminderTemplate,
    populatePhoneCallLeadTemplate,
    populateEmailEnquiryLeadTemplate,
    populateOpenEmailLeadTemplate,
    populateSentEmailLeadTemplate,
    populateContractorTemplate,
    populateSecurityGuardTemplate,
    QUOTE_REMINDER_TEMPLATE,
    PHONE_CALL_LEAD_REMINDER_TEMPLATE,
    EMAIL_ENQUIRY_LEAD_REMINDER_TEMPLATE,
    OPEN_EMAIL_LEAD_REMINDER_TEMPLATE,
    SENT_EMAIL_LEAD_REMINDER_TEMPLATE,
    CONTRACTOR_REMINDER_TEMPLATE,
    SECURITY_GUARD_REMINDER_TEMPLATE,
} = require("../services/emailTemplates");

const SITE_TZ = "America/Los_Angeles";

let isReminderRunning = false;

function getNextReminderTime(reminderTime, reminderDuration) {
    let nextReminder = null;

    switch (reminderDuration) {
        case "once":
        case "none":
            return null;

        case "everyday":
            nextReminder = moment
                .tz(reminderTime, "YYYY-MM-DD hh:mm A", SITE_TZ)
                .add(1, "day");
            break;

        case "once_a_week":
            nextReminder = moment
                .tz(reminderTime, "YYYY-MM-DD hh:mm A", SITE_TZ)
                .add(1, "week");
            break;

        case "twice_a_week":
            nextReminder = moment
                .tz(reminderTime, "YYYY-MM-DD hh:mm A", SITE_TZ)
                .add(3, "days");
            break;

        case "once_a_month":
            nextReminder = moment
                .tz(reminderTime, "YYYY-MM-DD hh:mm A", SITE_TZ)
                .add(1, "month");
            break;

        case "twice_a_month":
            nextReminder = moment
                .tz(reminderTime, "YYYY-MM-DD hh:mm A", SITE_TZ)
                .add(15, "days");
            break;
    }

    return nextReminder
        ? nextReminder.format("YYYY-MM-DD hh:mm A")
        : null;
}

function shouldSendReminder(item, currentMoment) {
    if (!item.reminderTime) {
        return false;
    }

    const reminderMoment = moment.tz(item.reminderTime, "YYYY-MM-DD hh:mm A", SITE_TZ);

    const shouldSend = reminderMoment.isSameOrBefore(currentMoment);

    if (!shouldSend) {
        return false;
    }

    const alreadySentToday =
        item.lastReminderSentAt &&
        moment(item.lastReminderSentAt).tz(SITE_TZ).format("YYYY-MM-DD") === currentMoment.format("YYYY-MM-DD");

    if (alreadySentToday) {
        return false;
    }

    return true;
}

async function processQuoteReminders(currentMoment) {
    const quoteForms = await QuoteForm.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = quoteForms.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populateQuoteReminderTemplate(
                QUOTE_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Quote Follow Up Reminder - ${item.name}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Error sending quote reminder:`, error.message
            );
        }
    }
}

async function processPhoneCallLeadReminders(currentMoment) {
    const phoneCallLeads = await PhoneCallLead.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = phoneCallLeads.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populatePhoneCallLeadTemplate(
                PHONE_CALL_LEAD_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Phone Call Lead Reminder - ${item.name}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Error sending phone call lead reminder:`, error.message);
        }
    }
}

async function processEmailEnquiryLeadReminders(currentMoment) {
    const emailEnquiryLeads = await EmailEnquiryLead.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = emailEnquiryLeads.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populateEmailEnquiryLeadTemplate(
                EMAIL_ENQUIRY_LEAD_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Email Enquiry Reminder - ${item.name}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Email enquiry reminder error:`, error.message);
        }
    }
}

async function processOpenEmailLeadReminders(currentMoment) {
    const openEmailLeads = await OpenEmailLeads.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = openEmailLeads.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populateOpenEmailLeadTemplate(
                OPEN_EMAIL_LEAD_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Open Email Lead Reminder - ${item.name}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Error sending open email lead reminder:`, error.message);
        }
    }
}

async function processSentEmailLeadReminders(currentMoment) {
    const sentEmailLeads = await SentEmailLeads.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = sentEmailLeads.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populateSentEmailLeadTemplate(
                SENT_EMAIL_LEAD_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Sent Email Lead Reminder - ${item.name}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Error sending sent email lead reminder:`, error.message);
        }
    }
}

async function processContractorReminders(currentMoment) {
    const contractors = await Contractor.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = contractors.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populateContractorTemplate(
                CONTRACTOR_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Contractor Reminder - ${item.name}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Error sending contractor reminder:`, error.message);
        }
    }
}

async function processSecurityGuardJobApplicationsReminders(currentMoment) {
    const guards = await SecurityGuard.find({
        reminderStatus: true,
        reminderTime: { $ne: null },
    });

    const filteredReminders = guards.filter((item) =>
        shouldSendReminder(item, currentMoment)
    );

    for (const item of filteredReminders) {
        try {
            const html = populateSecurityGuardTemplate(
                SECURITY_GUARD_REMINDER_TEMPLATE,
                item
            );

            await sendEmail(
                ["sales@securitybasegroup.com", "gurleenkaur58881@gmail.com"],
                `Security Guard Reminder - ${item.firstName} ${item.lastName}`,
                html
            );

            item.lastReminderSentAt = new Date();

            const nextReminder = getNextReminderTime(
                item.reminderTime,
                item.reminderDuration
            );

            if (nextReminder) {
                item.reminderTime = nextReminder;
            } else {
                item.reminderStatus = false;
            }

            await item.save();
        } catch (error) {
            console.log(`Error sending security guard reminder:`, error.message);
        }
    }
}

async function runReminderCron() {
    if (isReminderRunning) {
        return;
    }

    isReminderRunning = true;

    try {
        const currentMoment = moment().tz(SITE_TZ);

        await processQuoteReminders(currentMoment);

        await processPhoneCallLeadReminders(currentMoment);

        await processEmailEnquiryLeadReminders(currentMoment);

        await processOpenEmailLeadReminders(currentMoment);

        await processSentEmailLeadReminders(currentMoment);

        await processContractorReminders(currentMoment);

        await processSecurityGuardJobApplicationsReminders(currentMoment);
    } catch (error) {
        console.log("Reminder cron error:", error.message);
    } finally {
        isReminderRunning = false;
    }
}

cron.schedule("0 * * * *", async () => {
    try {
        await runReminderCron();
    } catch (error) {
        console.log("Cron execution error:", error.message);
    }
},
    {
        timezone: SITE_TZ,
    }
);