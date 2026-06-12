const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");

function extractString(val) {
    if (!val) return undefined;
    if (Array.isArray(val)) return val.join(", ");
    return String(val);
}

exports.receive = async (req, res) => {
  try {
    console.log("SendGrid webhook initiated: /sendgridWebhook/receive");
    console.log("Request headers:", req.headers);
    console.log("Request body:", req.body);

    const body = req.body;

    const from = body.from || "";
    const to = body.to || "";
    const subject = body.subject || "";
    const html = body.html || "";
    const text = body.text || "";
    
    let headers = {};
    if (body.headers) {
      try {
        headers = typeof body.headers === "string" ? JSON.parse(body.headers) : body.headers;
      } catch (err) {
        console.log("Failed to parse headers:", err.message);
        headers = {};
      }
    }
    
    const messageId = headers["message-id"] || body.email;
    const inReplyTo = headers["in-reply-to"] || "";
    const references = headers.references 
      ? (typeof headers.references === "string" ? headers.references.split(" ") : headers.references)
      : [];

    console.log("Parsed email fields:", {
      from,
      to,
      subject,
      messageId,
      inReplyTo,
      references,
    });

    let existingMessage = null;

    if (inReplyTo) {
      existingMessage = await EmailMessage.findOne({
        messageId: inReplyTo,
      });
      console.log("Existing message lookup result:", existingMessage);
    }

    let thread;

    if (existingMessage) {
      thread = await EmailThread.findById(existingMessage.thread);
      console.log("Found existing thread:", thread?._id);
    } else {
      thread = await EmailThread.create({
        subject,
        participants: [
          from,
          process.env.SENDGRID_SENDER_EMAIL,
        ],
      });
      console.log("Created new thread:", thread._id);
    }

    const message = await EmailMessage.create({
      thread: thread._id,
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      text,
      html,
      direction: "inbound",
      messageId,
      inReplyTo,
      references,
      raw: body,
    });

    console.log("Created inbound message:", message._id);

    thread.lastMessageAt = new Date();
    thread.lastMessageId = messageId;

    await thread.save();

    return res.status(200).json({
      success: true,
    });

  } catch (error) {
    console.log("SendGrid webhook error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
