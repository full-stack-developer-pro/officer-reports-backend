const axios = require("axios");
const crypto = require("crypto");
const BREVO_API = "https://api.brevo.com/v3/smtp/email";

async function sendEmail({
  to,
  subject,
  html,
  text,
  attachments,
  messageId,
  inReplyTo,
  references,
}) {
  const payload = {
    sender: {
      name: "Security Base Group",
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: Array.isArray(to) ? to.map(email => ({ email })) : [{ email: to }],
    subject,
    htmlContent: html || "",
    textContent: text || "",
  };

  if (Array.isArray(attachments) && attachments.length) {
    payload.attachment = attachments
      .filter((attachment) => attachment && attachment.content && (attachment.name || attachment.filename))
      .map((attachment) => ({
        content: attachment.content,
        name: attachment.name || attachment.filename,
      }));
  }

  payload.headers = {};

  if (messageId) {
    payload.headers["Message-ID"] = messageId;
  }

  if (inReplyTo) {
    payload.headers["In-Reply-To"] = inReplyTo;
  }

  if (references?.length) {
    payload.headers["References"] = references.join(" ");
  }

  const headers = {
    "api-key": process.env.BREVO_API_KEY,
    "Content-Type": "application/json",
  };

  const res = await axios.post(BREVO_API, payload, { headers });

  return res.data;
}

module.exports = { sendEmail };