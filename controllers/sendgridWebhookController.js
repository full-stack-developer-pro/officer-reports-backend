const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const crypto = require("crypto");
const { simpleParser } = require("mailparser");

function normalizeMessageId(value) {
  if (!value) return null;

  return value
    .replace(/^</, "")
    .replace(/>$/, "")
    .trim();
}

function decodeQuotedPrintable(input) {
  if (!input) return input;
  // Remove soft line breaks
  let out = input.replace(/=\r?\n/g, "");
  // Decode =XX hex sequences
  out = out.replace(/=([A-F0-9]{2})/gi, function (m, hex) {
    return String.fromCharCode(parseInt(hex, 16));
  });
  return out;
}

function extractHeader(
  rawHeaders,
  name
) {
  const regex = new RegExp(
    `^${name}:\\s*(.+)$`,
    "im"
  );

  return (
    rawHeaders
      ?.match(regex)?.[1]
      ?.trim() || ""
  );
}

exports.receive = async (req, res) => {
  try {
    const body = req.body;

    const from = body.from || "";
    const to = body.to || "";
    const subject = body.subject || "";
    let html = body.html || "";
    let text = body.text || "";

    if ((!html && !text) && body.email) {
      try {
        const { simpleParser } = require("mailparser");

        const parsed = await simpleParser(body.email);

        text = parsed.text || "";
        html = parsed.html || "";
      } catch (err) {
        console.error("MIME Parse Error:", err);
      }
    }

    const rawEmail = body.email || "";

    const messageId = normalizeMessageId(
      extractHeader(rawEmail, "Message-ID")
    );

    const inReplyTo = normalizeMessageId(
      extractHeader(rawEmail, "In-Reply-To")
    );

    const references =
      extractHeader(rawEmail, "References")
        ?.split(/\s+/)
        ?.map(normalizeMessageId)
        ?.filter(Boolean) || [];

    // Prevent duplicate inserts
    if (messageId) {
      const duplicate =
        await EmailMessage.findOne({
          messageId,
        });

      if (duplicate) {
        return res.status(200).json({
          success: true,
          duplicate: true,
        });
      }
    }

    let thread = null;

    // 1. Try In-Reply-To
    if (inReplyTo) {
      const parentMessage =
        await EmailMessage.findOne({
          messageId: inReplyTo,
        });

      if (parentMessage) {
        thread = await EmailThread.findById(
          parentMessage.thread
        );
      }
    }

    // 2. Try References
    if (!thread && references.length) {
      const parentMessage =
        await EmailMessage.findOne({
          messageId: {
            $in: references,
          },
        }).sort({
          createdAt: -1,
        });

      if (parentMessage) {
        thread = await EmailThread.findById(
          parentMessage.thread
        );
      }
    }

    // 3. Create thread if not found
    if (!thread) {
      thread = await EmailThread.create({
        subject,
        participants: [
          from,
          process.env.SENDGRID_SENDER_EMAIL,
        ],
      });
    }

    const message = await EmailMessage.create({
      thread: thread._id,
      from,
      to: typeof to === "string"
        ? to.split(",").map(e => e.trim())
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
      threadId: thread._id,
      messageId,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};