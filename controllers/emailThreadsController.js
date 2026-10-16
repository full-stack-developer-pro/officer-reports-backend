const axios = require("axios");
const crypto = require("crypto");
const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const sendgridService = require("../services/sendgridService");
const bombbombService = require("../services/bombbombService");


function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function getSafeHttpsUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch (error) {
    return null;
  }
}

function appendBombBombVideo(html, text, video) {
  const videoUrl = getSafeHttpsUrl(video.videoUrl);
  if (!videoUrl) {
    const error = new Error("The selected BombBomb video does not have a valid HTTPS playback URL.");
    error.statusCode = 502;
    throw error;
  }

  const title = escapeHtml(video.name || "Watch this video");
  const thumbnailUrl = getSafeHttpsUrl(video.thumbnailUrl);
  const thumbnail = thumbnailUrl
    ? `<a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(thumbnailUrl)}" alt="${title}" style="display:block;max-width:100%;height:auto;border:0"></a>`
    : "";
  const videoBlock = `<div style="margin:16px 0">${thumbnail}<p><a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer">Watch: ${title}</a></p></div>`;

  return {
    html: [html, videoBlock].filter(Boolean).join("\n"),
    text: [text, `Watch this video: ${videoUrl}`].filter(Boolean).join("\n\n"),
  };
}

function parseJsonField(field) {
  if (!field) return null;
  if (Array.isArray(field)) {
    return field;
  }
  try {
    return JSON.parse(field);
  } catch (err) {
    return null;
  }
}

function normalizeMessageId(value) {
  if (!value) return null;
  return value
    .replace(/^</, "")
    .replace(/>$/, "")
    .trim();
}

function getSenderEmail(contextModel) {
  const defaultSender = process.env.SENDGRID_SENDER_EMAIL;

  if (contextModel === "Officer") {
    return process.env.SENDGRID_SENDER_EMAIL_OFFICER || defaultSender;
  }

  if (contextModel === "Job") {
    return process.env.SENDGRID_SENDER_EMAIL_JOB || defaultSender;
  }

  if (contextModel === "Quote") {
    return process.env.SENDGRID_SENDER_EMAIL_QUOTE || defaultSender;
  }

  if (contextModel === "Individual") {
    return process.env.SENDGRID_SENDER_EMAIL_OFFICER || defaultSender;
  }

  if (contextModel === "JobIndividual") {
    return process.env.SENDGRID_SENDER_EMAIL_JOB || defaultSender;
  }

  if (contextModel === "QuoteIndividual") {
    return process.env.SENDGRID_SENDER_EMAIL_QUOTE || defaultSender;
  }

  return defaultSender;
}

async function fetchAttachmentContent(url) {
  if (!url) return null;
  const response = await axios.get(url, {
    responseType: "arraybuffer",
  });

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

  if (!content) { return null }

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
      cc,
      subject,
      text,
      html,
      body,
      attachments: rawAttachments,
      threadId,
      contextId,
      contextModel,
      notificationLinkType,
      from,
      senderEmail: bodySenderEmail,
      fromEmail,
      bombbombVideoId,
    } = req.body;

    const senderEmail = from || bodySenderEmail || fromEmail || getSenderEmail(contextModel);
    let emailText = text || body || "";

    let emailHtml = html || body || "";

    if (bombbombVideoId !== undefined && bombbombVideoId !== null) {
      if (typeof bombbombVideoId !== "string" || !bombbombVideoId.trim()) {
        return res.status(400).json({
          success: false,
          message: "bombbombVideoId must be a non-empty string.",
        });
      }

      const video = await bombbombService.getVideo(bombbombVideoId.trim());
      const messageContent = appendBombBombVideo(emailHtml, emailText, video);
      emailHtml = messageContent.html;
      emailText = messageContent.text;
    }

    const normalizedCc = cc
      ? (Array.isArray(cc) ? cc : String(cc).split(",")).map((e) => String(e).trim()).filter(Boolean)
      : [];

    const parsedAttachments = parseJsonField(rawAttachments) || rawAttachments;

    const requestAttachments = Array.isArray(parsedAttachments) ? parsedAttachments
      .filter((a) => a && a.content && (a.name || a.filename))
      .map((a) => ({
        content: a.content,
        name: a.name || a.filename,
        contentType: a.type || a.contentType,
        url: a.url,
      }))
      : [];

    const fileAttachments =
      Array.isArray(req.files)
        ? (
          await Promise.all(req.files.map(normalizeFileAttachment))).filter(Boolean) : [];

    const allAttachments = [...requestAttachments, ...fileAttachments];

    let thread = null;

    if (threadId) { thread = await EmailThread.findById(threadId) }

    const toList = Array.isArray(to) ? to : [to];
    const newParticipants = [...toList, senderEmail].filter(Boolean);
    const newCc = [...normalizedCc].filter(Boolean);

    if (!thread) {
      thread = await EmailThread.create({
        subject,
        participants: [...new Set(newParticipants)],
        cc: [...new Set(newCc)],
        contextId,
        contextModel,
        notificationLinkType,
        threadKey: crypto.randomUUID(),
      });
    } else {
      const updatedParticipants = [...new Set([...(thread.participants || []), ...newParticipants])];
      const updatedCc = [...new Set([...(thread.cc || []), ...newCc])];
      thread.participants = updatedParticipants;
      thread.cc = updatedCc;
    }

    const lastMessage = await EmailMessage.findOne({
      thread: thread._id,
    }).sort({ createdAt: -1 });
    const messageId = `<${crypto.randomUUID()}@reply.securitybasegroup.com>`;

    let inReplyTo = null;
    let references = [];

    if (lastMessage) {
      inReplyTo = lastMessage.messageId;

      references = [
        ...(lastMessage.references ||
          []),
        lastMessage.messageId,
      ];
    }

    await sendgridService.sendEmail({
      to,
      cc: normalizedCc,
      subject,
      text: emailText,
      html: emailHtml,
      attachments: allAttachments,
      messageId,
      inReplyTo,
      references,
      from: senderEmail,
    });

    const message =
      await EmailMessage.create({
        thread: thread._id,
        contextId,
        contextModel,
        notificationLinkType,
        from: senderEmail,
        to: Array.isArray(to) ? to : [to],
        cc: normalizedCc,
        subject,
        text: emailText,
        html: emailHtml,
        attachments: allAttachments.map((a) => ({ name: a.name, contentType: a.contentType, url: a.url, })),
        direction: "outbound",
        messageId: normalizeMessageId(messageId),
        inReplyTo,
        references,
      });

    thread.lastMessageAt = new Date();
    thread.lastMessageId = normalizeMessageId(messageId);
    await thread.save();

    return res.status(201).json({
      success: true,
      data: {
        thread,
        message,
      },
    });
  } catch (error) {
    console.error("Error sending email:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBombBombVideos = async (req, res) => {
  try {
    const pageNumber = req.query.pageNumber || "1";
    if (typeof pageNumber !== "string" || !/^[1-9]\d*$/.test(pageNumber)) {
      return res.status(400).json({
        success: false,
        message: "pageNumber must be a positive integer.",
      });
    }

    const searchTerm = req.query.searchTerm;
    if (searchTerm !== undefined && (typeof searchTerm !== "string" || searchTerm.length > 200)) {
      return res.status(400).json({
        success: false,
        message: "searchTerm must be a string of 200 characters or fewer.",
      });
    }

    const videos = await bombbombService.getVideos({
      searchTerm,
      pageNumber,
    });

    return res.status(200).json({
      success: true,
      data: videos,
      pageNumber,
    });
  } catch (error) {
    console.error("Error retrieving BombBomb videos:", error.message);
    return res.status(error.statusCode || 502).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBombBombSentHistory = async (req, res) => {
  try {
    const { pageNumber = "1", searchTerm, tagIds, copied, includeTags } = req.query;
    if (typeof pageNumber !== "string" || !/^[1-9]\d*$/.test(pageNumber)) {
      return res.status(400).json({
        success: false,
        message: "pageNumber must be a positive integer.",
      });
    }

    if (searchTerm !== undefined && (typeof searchTerm !== "string" || searchTerm.length > 200)) {
      return res.status(400).json({
        success: false,
        message: "searchTerm must be a string of 200 characters or fewer.",
      });
    }

    if (tagIds !== undefined && (
      typeof tagIds !== "string" ||
      !tagIds.split(",").every((tagId) => tagId.trim()) ||
      tagIds.split(",").length > 10
    )) {
      return res.status(400).json({
        success: false,
        message: "tagIds must contain a comma-separated list of up to 10 tag IDs.",
      });
    }

    if (copied !== undefined && !["true", "false"].includes(copied)) {
      return res.status(400).json({
        success: false,
        message: "copied must be true or false.",
      });
    }

    if (includeTags !== undefined && !["true", "false"].includes(includeTags)) {
      return res.status(400).json({
        success: false,
        message: "includeTags must be true or false.",
      });
    }

    const data = await bombbombService.getSentHistory({
      pageNumber,
      searchTerm,
      tagIds,
      copied,
      includeTags,
    });

    return res.status(200).json({
      success: true,
      data,
      pageNumber,
    });
  } catch (error) {
    console.error("Error retrieving BombBomb sent history:", error.message);
    return res.status(error.statusCode || 502).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBombBombSentEmailById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Email ID is required.",
      });
    }

    const email = await bombbombService.getSentEmailById(id.trim());
    if (!email) {
      return res.status(404).json({
        success: false,
        message: "BombBomb email not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: email,
    });
  } catch (error) {
    console.error("Error retrieving BombBomb email:", error.message);
    return res.status(error.statusCode || 502).json({
      success: false,
      message: error.message,
    });
  }
};

exports.startBombBombOAuth = async (req, res) => {
  try {
    return res.redirect(302, bombbombService.createBombBombOAuthAuthorizationUrl());
  } catch (error) {
    console.error("Error starting BombBomb OAuth:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.completeBombBombOAuth = async (req, res) => {
  try {
    if (req.query.error) {
      return res.status(400).json({
        success: false,
        message: "BombBomb authorization was not granted.",
      });
    }

    await bombbombService.completeBombBombOAuthCallback({
      code: req.query.code,
      state: req.query.state,
    });
    return res.status(200).json({
      success: true,
      message: "BombBomb is authorized. You can close this window.",
    });
  } catch (error) {
    console.error("Error completing BombBomb OAuth:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBombBombTemplates = async (req, res) => {
  try {
    const { search, type } = req.query;
    if (search !== undefined && (typeof search !== "string" || search.length > 200)) {
      return res.status(400).json({
        success: false,
        message: "search must be a string of 200 characters or fewer.",
      });
    }

    const templates = await bombbombService.getEmailTemplates({ search, type });
    return res.status(200).json({
      success: true,
      data: templates,
      total: templates.length,
    });
  } catch (error) {
    console.error("Error retrieving BombBomb email templates:", error.message);
    return res.status(error.statusCode || 502).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBombBombTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Template ID is required.",
      });
    }

    const { type } = req.query;
    const template = await bombbombService.getEmailTemplateById(id.trim(), { type });

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "BombBomb email template not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: template,
    });
  } catch (error) {
    console.error("Error retrieving BombBomb email template:", error.message);
    return res.status(error.statusCode || 502).json({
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

exports.getById = async (req, res) => {
  try {
    const { id } = req.params;
    const emailMessage = await EmailMessage.findById(id)
      .populate("participants", "name email");
    res.json({ success: true, message: "Email retrieved successfully", data: emailMessage });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAllIndividualThreads = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const { search } = req.query;

    const query = {
      contextId: null,
      contextModel: "Individual",
    };

    if (search) {
      query.$or = [
        { subject: { $regex: search, $options: "i" } },
        { participants: { $regex: search, $options: "i" } },
        { cc: { $regex: search, $options: "i" } },
      ];
    }

    const [threads, total] = await Promise.all([
      EmailThread.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      EmailThread.countDocuments(query)
    ]);

    return res.json({
      success: true,
      message: "Individual threads retrieved successfully",
      data: threads,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
}

exports.getByThreadId = async (req, res) => {
  try {
    const { threadId } = req.params;
    const messages = await EmailMessage.find({ thread: threadId }).sort({ createdAt: 1 });
    res.json({ success: true, message: "Messages retrieved successfully", data: messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const { threadId } = req.params;
    const deletedMessage = await EmailThread.deleteOne({ _id: threadId });

    await EmailMessage.deleteMany({ thread: threadId });
    res.json({ success: true, message: "Emails thread deleted successfully", data: deletedMessage });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getJobAndQuoteThreads = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const { contextModel, senderEmail } = req.query;

    if (!["JobIndividual", "QuoteIndividual"].includes(contextModel)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contextModel. Must be 'JobIndividual' or 'QuoteIndividual'.",
      });
    }

    const query = { contextModel };

    if (senderEmail) {
      query.$or = [
        { participants: { $regex: senderEmail, $options: "i" } },
        { cc: { $regex: senderEmail, $options: "i" } },
      ];
    }

    const [threads, total] = await Promise.all([
      EmailThread.find(query)
        .sort({ lastMessageAt: -1, createdAt: -1 })
        .lean()
        .skip(skip)
        .limit(limit),
      EmailThread.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      message: "Threads retrieved successfully.",
      data: threads,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};