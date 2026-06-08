const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");

function extractString(val) {
    if (!val) return undefined;
    if (Array.isArray(val)) return val.join(", ");
    return String(val);
}

exports.receive = async (req, res) => {
  try {
    const body = req.body;
    const headers = body.headers || {};
    const from = body.envelope?.from || headers.from;
    const to = body.envelope?.to || headers.to;
    const subject = headers.subject || "";
    const html = body.html || "";
    const text = body.plain || "";
    const messageId = headers["message-id"];
    const inReplyTo = headers["in-reply-to"];
    const references = headers.references ? headers.references.split(" ") : [];

    let existingMessage = null;

    if (inReplyTo) {

      existingMessage = await EmailMessage.findOne({
        messageId: inReplyTo,
      });

    }

    let thread;

    if (existingMessage) {

      thread = await EmailThread.findById(
        existingMessage.thread
      );
    } else {
      thread = await EmailThread.create({
        subject,
        participants: [
          from,
          process.env.BREVO_SENDER_EMAIL,
        ],
      });
    }

    const message = await EmailMessage.create({
      thread: thread._id,
      from,
      to: Array.isArray(to)
        ? to
        : [to],
      subject,
      text,
      html,
      direction: "inbound",
      messageId,
      inReplyTo,
      references,
      raw: body,
    });

    thread.lastMessageAt = new Date();
    thread.lastMessageId = messageId;

    await thread.save();

    return res.status(200).json({
      success: true,
    });

  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
