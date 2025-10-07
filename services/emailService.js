const nodemailer = require('nodemailer');
const moment = require('moment-timezone');

const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    }
});

const sendEmail = (to, subject, text) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: to,
        subject: subject,
        html: text
    };

    return new Promise((resolve, reject) => {
        transporter.sendMail(mailOptions, (err, info) => {
            if (err) {
                reject(err);
            } else {
                resolve(info);
            }
        });
    });
};

async function sendOfficerLeftSiteEmail({
    officerName,
    siteName,
    distance,
    allowedRadius,
    timestamp
}) {
    try {
        const subject = `🚨 Officer Left Site Location - ${officerName}`;
        const formattedTime = moment(timestamp).tz("America/Los_Angeles").format("YYYY-MM-DD HH:mm:ss");

        const html = `
      <div style="font-family: Arial, sans-serif; padding: 15px; color: #333;">
        <h2 style="color: #d9534f;">Officer Not At Site</h2>
        <p><strong>Officer:</strong> ${officerName}</p>
        <p><strong>Site:</strong> ${siteName}</p>
        <p><strong>Distance from Site:</strong> ${distance.toFixed(1)} m</p>
        <p><strong>Allowed Radius:</strong> ${allowedRadius} m</p>
        <p><strong>Time:</strong> ${formattedTime}</p>
        <p>This alert was automatically generated when the officer was detected outside the assigned site.</p>
        <hr/>
        <p style="font-size: 12px; color: #888;">This is an automated message. The system detected the officer's location outside the site location.</p>
      </div>
    `;

        await transporter.sendMail({
            from: `"Security Alert System" <${process.env.EMAIL_USER}>`,
            to: ["mike@securitybasegroup.com", "musa@securitybasegroup.com"],
            subject,
            html
        });
    } catch (error) {
        console.error("Email send failed:", error.message);
    }
}

const sendSiteVisitReminderEmail = async (site) => {
  try {
    const mailOptions = {
      from: `"Site Visit Reminder" <${process.env.EMAIL_USER}>`,
      to: ["mike@securitybasegroup.com", "musa@securitybasegroup.com"],
      subject: `Reminder: Site visit overdue for ${site.siteName || "a site"}`,
      html: `
        <h3>Site Visit Reminder</h3>
        <p>The following site has not been visited in the last 30 days:</p>
        <ul>
          <li><b>Site Name:</b> ${site.siteName || "N/A"}</li>
          <li><b>Last Visit:</b> ${site.lastSiteVisitDate?.toDateString() || "N/A"}</li>
        </ul>
        <p>Please schedule a visit soon.</p>
      `,
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error("Error sending site visit reminder email:", error.message);
  }
};

module.exports = {
    sendEmail,
    sendOfficerLeftSiteEmail,
    sendSiteVisitReminderEmail,
    transporter
};
