const axios = require("axios");
const crypto = require("crypto");
const BREVO_API = "https://api.brevo.com/v3/smtp/email";

async function sendEmail({
  to,
  subject,
  html,
  text,
  messageId,
  inReplyTo,
  references,
}) {
  const payload = {
    sender: {
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: Array.isArray(to) ? to.map(email => ({ email })) : [{ email: to }],
    subject,
    htmlContent: html || "",
    textContent: text || "",
  };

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