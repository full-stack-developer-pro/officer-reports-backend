const Site = require('../models/sitesModel');
const moment = require('moment');
const nodemailer = require('nodemailer');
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
    },
    {
        name: 'IncidentReport',
        model: require('../models/incidentReportModel'),
        templateFn: incidentReportTemplate,
    },
    {
        name: 'MaintenanceReport',
        model: require('../models/maintenanceReportModel'),
        templateFn: maintenanceReportTemplate,
    },
    {
        name: 'ParkingViolationReport',
        model: require('../models/parkingViolationModel'),
        templateFn: parkingViolationReportTemplate,
    },
    {
        name: 'PassOnLogReport',
        model: require('../models/passOnLogWriteModel'),
        templateFn: passOnLogReportTemplate,
    },
    {
        name: 'TemperatureLogReport',
        model: require('../models/temperatureLogModel'),
        templateFn: temperatureLogReportTemplate,
    },
    {
        name: 'TourStopReport',
        model: require('../models/tourStopCheckInOutModel'),
        templateFn: tourStopCheckInOutReportTemplate,
    },
    {
        name: 'TruckCheckInOutReport',
        model: require('../models/truckCheckInModel'),
        templateFn: truckCheckInOutReportTemplate,
    },
    {
        name: 'VisitorLogReport',
        model: require('../models/visitorModel'),
        templateFn: visitorLogTemplate,
    },
];

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});


async function sendEmail(emailData) {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: emailData.to.join(', '),
            subject: emailData.subject,
            html: emailData.html
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent: ${info.messageId}`);
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
}

async function processReports() {
    try {
        for (const reportType of reportModels) {
            const unsentReports = await reportType.model.find({
                emailSent: false,
                createdAt: { $exists: true }
            }).lean();

            for (const report of unsentReports) {
                try {
                    const clientSite = await Site.findById(report.clientSiteId)
                        .select('emailSendingDuration').lean();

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

                        if (!emailData.to || emailData.to.length < 2) {
                            throw new Error(`Missing recipient emails for report ${report._id}`);
                        }

                        let clientSent = false;
                        let adminSent = false;

                        const adminEmail = {
                            ...emailData,
                            to: [emailData.to[1]]
                        };
                        adminSent = await sendEmail(adminEmail);

                        if (report.emailSendToClient === true) {
                            const clientEmail = {
                                ...emailData,
                                to: [emailData.to[0]]
                            };
                            clientSent = await sendEmail(clientEmail);
                        } else {
                            console.log(`Skipping client email`);
                            clientSent = true;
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
