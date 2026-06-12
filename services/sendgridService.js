const sgMail = require("@sendgrid/mail");
sgMail.setApiKey(process.env.SENDGRID_API_KEY);
const SENDGRID_SENDER = process.env.SENDGRID_SENDER_EMAIL;

async function sendEmail({
    to,
    subject,
    text,
    html,
    attachments,
    messageId,
    inReplyTo,
    references,
}) {
    try {
        const msg = {
            to: Array.isArray(to) ? to : [to],
            from: SENDGRID_SENDER,
            subject,
            text,
            html,
            replyTo: "reply@reply.securitybasegroup.com",
            headers: {},
        };

        if (messageId) {
            msg.headers["Message-ID"] = messageId;
        }
        if (inReplyTo) {
            msg.headers["In-Reply-To"] = inReplyTo;
        }
        if (references && Array.isArray(references) && references.length > 0) {
            msg.headers["References"] = references.join(" ");
        }

        if (attachments && Array.isArray(attachments) && attachments.length > 0) {
            msg.attachments = attachments.map((attachment) => ({
                content: attachment.content,
                filename: attachment.name,
                type: attachment.contentType,
                disposition: "attachment",
            }));
        }

        const response = await sgMail.send(msg);

        console.log("Email sent successfully via SendGrid:", response[0].statusCode);
        return { messageId: response[0].headers["x-message-id"] || messageId };
    } catch (error) {
        console.error("Error sending email via SendGrid:", error.message);
        throw error;
    }
}

module.exports = { sendEmail };
