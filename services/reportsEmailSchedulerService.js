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
       // console.log('Checking for unsent reports...', new Date());

        for (const reportType of reportModels) {
            const unsentReports = await reportType.model.find({
                emailSent: false,
                createdAt: { $exists: true }
            }).lean();

            for (const report of unsentReports) {
                try {
                    const clientSite = await Site.findById(report.clientSiteId)
                        .select('emailSendingDuration')
                        .lean();

                    if (!clientSite) {
                        console.warn(`Client site not found for report ${report._id}`);
                        continue;
                    }

                    const reportCreatedAt = moment.utc(report.createdAt);
                    // console.log("reportCreatedAt", reportCreatedAt)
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
                        const email = await reportType.templateFn(report);
                        await sendEmail(email);
                        await reportType.model.updateOne(
                            { _id: report._id },
                            { $set: { emailSent: true } }
                        );
                        console.log(`Sent ${reportType.name} report ${report._id}`);
                    }
                } catch (err) {
                    console.error(`Error processing report ${report._id}:`, err);
                }
            }
        }
    } catch (error) {
        console.error('Error in report processing:', error);
    }
}

// async function processReports() {
//     try {
//         console.log(`[${new Date().toISOString()}] Checking for unsent reports...`);

//         for (const reportType of reportModels) {
//             const unsentReports = await reportType.model.find({
//                 emailSent: false,
//                 createdAt: { $exists: true }
//             }).lean();

//             for (const report of unsentReports) {
//                 try {
//                     const clientSite = await Site.findById(report.clientSiteId)
//                         .select('emailSendingDuration')
//                         .lean();

//                     if (!clientSite) {
//                         console.warn(`Client site not found for report ${report._id}`);
//                         continue;
//                     }

//                     const reportCreatedAt = moment.utc(report.createdAt);
//                     console.log(`[${new Date().toISOString()}] Processing report ${report._id}`);
//                     console.log(`- Created at (UTC): ${reportCreatedAt.format('YYYY-MM-DD HH:mm:ss')}`);

//                     // Clone the moment to avoid mutation
//                     const sendTime = reportCreatedAt.clone();
//                     let duration = '';

//                     switch (clientSite.emailSendingDuration) {
//                         case '8_hours':
//                             sendTime.add(8, 'hours');
//                             duration = '8 hours';
//                             break;
//                         case '1_day':
//                             sendTime.add(1, 'day');
//                             duration = '1 day';
//                             break;
//                         case '1_week':
//                             sendTime.add(1, 'week');
//                             duration = '1 week';
//                             break;
//                         case '1_month':
//                             sendTime.add(1, 'month');
//                             duration = '1 month';
//                             break;
//                     }

//                     const currentTime = moment.utc();
//                     console.log(`- Will send after: ${duration} (at UTC ${sendTime.format('YYYY-MM-DD HH:mm:ss')})`);
//                     console.log(`- Current UTC time: ${currentTime.format('YYYY-MM-DD HH:mm:ss')}`);
//                     console.log(`- Time remaining: ${moment.duration(sendTime.diff(currentTime)).humanize()}`);

//                     if (currentTime.isSameOrAfter(sendTime)) {
//                         console.log(`- ACTION: Sending email now...`);
//                         const email = await reportType.templateFn(report);
//                         await sendEmail(email);
//                         await reportType.model.updateOne(
//                             { _id: report._id },
//                             { $set: { emailSent: true, emailSentAt: new Date() } }
//                         );
//                         console.log(`- SUCCESS: Email sent for report ${report._id}`);
//                     } else {
//                         console.log(`- STATUS: Not yet time to send (will send in ${moment.duration(sendTime.diff(currentTime)).humanize()})`);
//                     }
//                 } catch (err) {
//                     console.error(`ERROR processing report ${report._id}:`, err);
//                 }
//             }
//         }
//     } catch (error) {
//         console.error('MAIN PROCESSING ERROR:', error);
//     }
// }

cron.schedule('* * * * *', processReports);

module.exports = processReports;