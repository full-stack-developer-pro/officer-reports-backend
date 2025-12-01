const Site = require('../models/sitesModel');
const axios = require("axios");
const moment = require('moment');
const cron = require('node-cron');
const { dailyActivityTemplate,
    incidentReportTemplate,
    maintenanceReportTemplate,
    parkingViolationReportTemplate,
    passOnLogReportTemplate,
    visitorLogTemplate,
    temperatureLogReportTemplate,
    tourStopCheckInOutReportTemplate,
    truckCheckInOutReportTemplate } = require('./emailTemplates');
const reportModels = [
    {
        name: 'DailyActivityReport',
        model: require('../models/dailyActivityReportModel'),
        templateFn: dailyActivityTemplate,
        emailField: 'DAREmailEnabled'
    },
    {
        name: 'IncidentReport',
        model: require('../models/incidentReportModel'),
        templateFn: incidentReportTemplate,
        emailField: 'IREmailEnabled'
    },
    {
        name: 'MaintenanceReport',
        model: require('../models/maintenanceReportModel'),
        templateFn: maintenanceReportTemplate,
        emailField: 'MREmailEnabled'
    },
    {
        name: 'ParkingViolationReport',
        model: require('../models/parkingViolationModel'),
        templateFn: parkingViolationReportTemplate,
        emailField: 'PVREmailEnabled'
    },
    {
        name: 'PassOnLogReport',
        model: require('../models/passOnLogWriteModel'),
        templateFn: passOnLogReportTemplate,
        emailField: 'POLREmailEnabled'
    },
    {
        name: 'TemperatureLogReport',
        model: require('../models/temperatureLogModel'),
        templateFn: temperatureLogReportTemplate,
        emailField: 'TCREmailEnabled'
    },
    {
        name: 'TourStopReport',
        model: require('../models/tourStopCheckInOutModel'),
        templateFn: tourStopCheckInOutReportTemplate,
        emailField: 'TSREmailEnabled'
    },
    {
        name: 'TruckCheckInOutReport',
        model: require('../models/truckCheckInModel'),
        templateFn: truckCheckInOutReportTemplate,
        emailField: 'TLREmailEnabled'
    },
    {
        name: 'VisitorLogReport',
        model: require('../models/visitorModel'),
        templateFn: visitorLogTemplate,
        emailField: 'VCREmailEnabled'
    },
];

async function sendEmailAPI(to, subject, htmlContent) {
    try {
        const payload = {
            sender: {
                name: "Security Base Group",
                email: process.env.BREVO_SENDER_EMAIL,
            },
            to: Array.isArray(to)
                ? to.map(email => ({ email }))
                : [{ email: to }],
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
        return true;

    } catch (error) {
        console.error("Brevo API email error:", error.response?.data || error.message);
        throw error;
    }
}

async function sendEmail(emailData) {
    return sendEmailAPI(emailData.to, emailData.subject, emailData.html);
}

async function processReports() {
    try {
        //console.log('Starting report processing job...');
        for (const reportType of reportModels) {
            const unsentReports = await reportType.model.find({
                emailSent: false,
                createdAt: { $exists: true }
            }).lean();

            for (const report of unsentReports) {
                try {
                    const clientSite = await Site.findById(report.clientSiteId)
                        .select('emailSendingDuration IREmailEnabled DAREmailEnabled FIREmailEnabled MREmailEnabled TSREmailEnabled PVREmailEnabled TLREmailEnabled TCREmailEnabled VCREmailEnabled POLREmailEnabled').lean();

                    if (!clientSite) {
                        continue;
                    }

                    const reportCreatedAt = moment.utc(report.createdAt);
                    let sendTime;

                    switch (clientSite.emailSendingDuration) {
                        case '8_hours':
                            sendTime = reportCreatedAt.add(8, 'hours');
                            break;
                        case '1_day':
                            sendTime = reportCreatedAt.add(1, 'day');
                            break;
                        case '1_week':
                            sendTime = reportCreatedAt.add(1, 'week');
                            break;
                        case '1_month':
                            sendTime = reportCreatedAt.add(1, 'month');
                            break;
                    }

                    if (moment().isSameOrAfter(sendTime)) {
                        const emailData = await reportType.templateFn(report);

                        let adminSent = false;
                        let clientSent = true;

                        if (emailData.to && emailData.to[1]) {
                            const adminEmail = {
                                ...emailData,
                                to: [emailData.to[1]]
                            };
                            adminSent = await sendEmail(adminEmail);
                        } else {
                            adminSent = true;
                        }

                        const isEmailEnabled = clientSite[reportType.emailField];
                        if (isEmailEnabled === true && emailData.to && emailData.to[0]) {
                            const clientEmail = {
                                ...emailData,
                                to: [emailData.to[0]]
                            };
                            clientSent = await sendEmail(clientEmail);
                        }

                        if (adminSent && clientSent) {
                            await reportType.model.updateOne(
                                { _id: report._id },
                                { $set: { emailSent: true } }
                            );
                        } else {
                            throw new Error(`Email sending failed for report ${report._id}`);
                        }
                    }
                } catch (error) {
                    console.error(`Error processing report ${report._id}:`, error);
                }
            }
        }
    } catch (error) {
        console.error('Error in report processing:', error);
    }
};

cron.schedule('* * * * *', processReports);

module.exports = processReports;
