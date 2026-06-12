const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const { simpleParser } = require("mailparser");
const cheerio = require("cheerio");

function normalizeMessageId(value) {
  if (!value) return null;

  return value
    .replace(/^</, "")
    .replace(/>$/, "")
    .trim();
}

function extractHeader(rawHeaders, name) {
  const regex = new RegExp(
    `^${name}:\\s*(.+)$`,
    "im"
  );

  return (
    rawHeaders?.match(regex)?.[1]?.trim() || ""
  );
}

function cleanTextReply(text = "") {
  if (!text) return "";

  text = text.replace(
    /\nOn\s.+?wrote:\s*[\s\S]*$/i,
    ""
  );

  text = text.replace(
    /\n-{2,}\s*Original Message\s*-{2,}[\s\S]*$/i,
    ""
  );

  text = text.replace(
    /\nFrom:.*[\s\S]*$/i,
    ""
  );

  return text.trim();
}

function cleanHtmlReply(html = "") {
  if (!html) return "";

  const $ = cheerio.load(html);

  $(".gmail_quote").remove();
  $(".gmail_attr").remove();

  $("blockquote").remove();

  $("img").each((_, el) => {
    const src = $(el).attr("src") || "";

    if (
      src.includes("sendgrid.net") ||
      $(el).attr("width") === "1"
    ) {
      $(el).remove();
    }
  });

  let cleaned = $("body").html();

  if (!cleaned) {
    cleaned = $.html();
  }

  return cleaned.trim();
}

exports.receive = async (req, res) => {
  try {
    const body = req.body;

    const from = body.from || "";
    const to = body.to || "";
    const subject = body.subject || "";

    let text = "";
    let html = "";

    const rawEmail = body.email || "";

    if (rawEmail) {
      const parsed = await simpleParser(rawEmail);

      text = parsed.text || "";
      html = parsed.html || "";
    } else {
      text = body.text || "";
      html = body.html || "";
    }

    text = cleanTextReply(text);
    html = cleanHtmlReply(html);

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
      to:
        typeof to === "string"
          ? to
              .split(",")
              .map((email) => email.trim())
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
      savedText: text,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};