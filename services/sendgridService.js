const sgMail = require("@sendgrid/mail");
sgMail.setApiKey(process.env.SENDGRID_API_KEY);
const SENDGRID_SENDER = process.env.SENDGRID_SENDER_EMAIL;

async function sendEmail({
    to,
    cc,
    subject,
    text,
    html,
    attachments,
    messageId,
    inReplyTo,
    references,
    from,
}) {
    try {
        const senderEmail = from || SENDGRID_SENDER;
        const msg = {
            to: Array.isArray(to) ? to : [to],
            from: `Security Base Group<${senderEmail}>`,
            subject,
            text,
            html,
            replyTo: "reply@reply.securitybasegroup.com",
            headers: {},
        };

        if (cc) {
            const ccList = (Array.isArray(cc) ? cc : [cc]).map(e => typeof e === 'string' ? e.trim() : '').filter(Boolean);
            if (ccList.length > 0) {
                msg.cc = ccList;
            }
        }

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

        return { messageId: response[0].headers["x-message-id"] || messageId };
    } catch (error) {
        console.error("Error sending email via SendGrid:", error.message);
        throw error;
    }
}

module.exports = { sendEmail };
