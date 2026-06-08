const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const brevoService = require("../services/brevoService");
const crypto = require("crypto");

exports.sendEmail = async (req, res) => {
  try {
    const {
      to,
      subject,
      text,
      html,
      threadId,
    } = req.body;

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
          process.env.BREVO_SENDER_EMAIL,
        ],
        threadKey,
      });
    }

    const messageId = `<${crypto.randomUUID()}sale@securitybasegroup.com>`;

    const lastMessage = await EmailMessage
      .findOne({ thread: thread._id })
      .sort({ createdAt: -1 });

    const resp = await brevoService.sendEmail({
      to,
      subject,
      text,
      html,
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
      from: process.env.BREVO_SENDER_EMAIL,
      to: Array.isArray(to) ? to : [to],
      subject,
      text,
      html,
      direction: "outbound",
      messageId,
      inReplyTo: lastMessage?.messageId,
      references: lastMessage?.references
        ? [...lastMessage.references, lastMessage.messageId]
        : [],
      raw: resp,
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

exports.getThreads = async (req, res) => {
  try {
    const threads = await EmailThread.find().sort({ lastMessageAt: -1 });
    res.json({ success: true, data: threads });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getThreadById = async (req, res) => {
  try {
    const thread = await EmailThread.findById(req.params.id);
    if (!thread) return res.status(404).json({ success: false, message: "Thread not found" });
    const messages = await EmailMessage.find({ thread: thread._id }).sort({ createdAt: 1 });
    res.json({ success: true, data: { thread, messages } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
