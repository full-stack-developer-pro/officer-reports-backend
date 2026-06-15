const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const { simpleParser } = require("mailparser");
const cheerio = require("cheerio");
const fs = require("fs");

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

function parseJsonField(field) {
  if (!field) return null;
  if (Array.isArray(field)) return field;
  try {
    return JSON.parse(field);
  } catch (err) {
    return null;
  }
}

async function normalizeFileAttachment(file) {
  if (!file) return null;

  const name =
    file.originalname || file.filename || file.name || "attachment";
  const contentType =
    file.mimetype || file.contentType || file.type || "application/octet-stream";

  let content = null;
  if (file.buffer) {
    content = file.buffer.toString("base64");
  } else if (file.content) {
    content = Buffer.isBuffer(file.content)
      ? file.content.toString("base64")
      : Buffer.from(file.content, "binary").toString("base64");
  } else if (file.path && fs.existsSync(file.path)) {
    content = fs.readFileSync(file.path).toString("base64");
  }

  if (!content) return null;

  return {
    content,
    name,
    contentType,
    url: file.path || file.secure_url,
  };
}

function normalizeParsedAttachment(attachment) {
  if (!attachment) return null;
  const content = attachment.content;
  if (!content) return null;

  return {
    name: attachment.filename || attachment.name || "attachment",
    contentType: attachment.contentType || attachment.type || "application/octet-stream",
    content: Buffer.isBuffer(content)
      ? content.toString("base64")
      : Buffer.from(content, "binary").toString("base64"),
    url: null,
  };
}

exports.receive = async (req, res) => {
  try {
    const body = req.body;

    const from = body.from || "";
    const to = body.to || "";
    const subject = body.subject || "";

    const contextId = body.contextId || null;

    let text = "";
    let html = "";

    const rawEmail = body.email || "";

    if (rawEmail) {
      const parsed = await simpleParser(rawEmail);

      text = parsed.text || "";
      html = parsed.html || "";
      const parsedAttachments = Array.isArray(parsed.attachments)
        ? parsed.attachments
            .map(normalizeParsedAttachment)
            .filter(Boolean)
        : [];
      body.parsedAttachments = parsedAttachments;
    } else {
      text = body.text || "";
      html = body.html || "";
    }

    text = cleanTextReply(text);
    html = cleanHtmlReply(html);

    const requestAttachments = parseJsonField(body.attachments) || [];
    const normalizedRequestAttachments = Array.isArray(requestAttachments)
      ? requestAttachments
          .filter((a) => a && (a.content || a.url))
          .map((attachment) => ({
            content: attachment.content,
            name: attachment.name || attachment.filename || "attachment",
            contentType: attachment.type || attachment.contentType,
            url: attachment.url,
          }))
      : [];
    const fileAttachments = Array.isArray(req.files)
      ? (await Promise.all(req.files.map(normalizeFileAttachment))).filter(Boolean)
      : [];
    const parsedAttachments = Array.isArray(body.parsedAttachments)
      ? body.parsedAttachments
      : [];
    const allAttachments = [
      ...parsedAttachments,
      ...normalizedRequestAttachments,
      ...fileAttachments,
    ];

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
        contextId: contextId || null,
      });
    }

    const finalContextId = contextId || (thread && thread.contextId) || null;

    const message = await EmailMessage.create({
      thread: thread._id,
      contextId: finalContextId,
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
      attachments: allAttachments,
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