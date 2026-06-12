const axios = require("axios");
const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const sendgridService = require("../services/sendgridService");
const crypto = require("crypto");

function parseJsonField(field) {
  if (!field) return null;
  if (Array.isArray(field)) return field;
  try {
    return JSON.parse(field);
  } catch (err) {
    return null;
  }
}

async function fetchAttachmentContent(url) {
  if (!url) return null;
  const response = await axios.get(url, { responseType: "arraybuffer" });
  return Buffer.from(response.data, "binary").toString("base64");
}

async function normalizeFileAttachment(file) {
  if (!file) return null;

  const url = file.path || file.secure_url;
  const name = file.originalname || file.filename || file.public_id || "attachment";
  const contentType = file.mimetype || file.contentType || file.type;

  let content = null;
  if (file.buffer) {
    content = file.buffer.toString("base64");
  } else if (url) {
    content = await fetchAttachmentContent(url);
  }

  if (!content) return null;

  return {
    content,
    name,
    contentType,
    url,
  };
}

exports.sendEmail = async (req, res) => {
  try {
    const {
      to,
      subject,
      text,
      html,
      body,
      attachments: rawAttachments,
      threadId,
      contextId
    } = req.body;

    const emailText = text || body || "";
    const emailHtml = html || body || "";

    const parsedAttachments = parseJsonField(rawAttachments) || rawAttachments;

    const requestAttachments = Array.isArray(parsedAttachments)
      ? parsedAttachments
        .filter((attachment) => attachment && attachment.content && (attachment.name || attachment.filename))
        .map((attachment) => ({
          content: attachment.content,
          name: attachment.name || attachment.filename,
          contentType: attachment.type || attachment.contentType || attachment.mimeType || undefined,
          url: attachment.url,
        }))
      : [];

    const fileAttachments = Array.isArray(req.files)
      ? (await Promise.all(req.files.map(normalizeFileAttachment))).filter(Boolean)
      : [];

    const allAttachments = [...requestAttachments, ...fileAttachments];

    const savedAttachments = allAttachments.map((attachment) => ({
      name: attachment.name,
      contentType: attachment.contentType,
      url: attachment.url,
    }));

    let thread;
    if (threadId) {
      thread = await EmailThread.findById(threadId);
    }

    if (!thread) {
      const threadKey = crypto.randomUUID();

      thread = await EmailThread.create({
        subject,
        participants: [
          ...(Array.isArray(to) ? to : [to]),
          process.env.SENDGRID_SENDER_EMAIL,
        ],
        threadKey,
      });
    }

    const messageId = `<${crypto.randomUUID()}>`;

    const lastMessage = await EmailMessage
      .findOne({ thread: thread._id })
      .sort({ createdAt: -1 });

    const resp = await sendgridService.sendEmail({
      to,
      subject,
      text: emailText,
      html: emailHtml,
      attachments: allAttachments,
      messageId,
      inReplyTo: lastMessage?.messageId,
      references: lastMessage?.references
        ? [...lastMessage.references, lastMessage.messageId]
        : lastMessage?.messageId
          ? [lastMessage.messageId]
          : [],
    });

    const message = await EmailMessage.create({
      thread: thread._id,
      from: process.env.SENDGRID_SENDER_EMAIL,
      to: Array.isArray(to) ? to : [to],
      subject,
      text: emailText,
      html: emailHtml,
      attachments: savedAttachments,
      direction: "outbound",
      messageId,
      contextId,
      inReplyTo: lastMessage?.messageId,
      references: lastMessage?.references
        ? [...lastMessage.references, lastMessage.messageId]
        : [],
    });

    thread.lastMessageAt = new Date();
    thread.lastMessageId = messageId;

    await thread.save();

    res.status(201).json({
      success: true,
      data: {
        thread,
        message,
      },
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

exports.getThreadByContextId = async (req, res) => {
  try {
    const { contextId } = req.params;

    const messages = await EmailMessage.find({ contextId }).sort({ createdAt: 1 });
    res.json({ success: true, message: "Messages retrieved successfully", data: messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
