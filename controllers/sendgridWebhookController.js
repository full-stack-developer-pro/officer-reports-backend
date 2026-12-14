const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");
const NotificationService = require("../services/notificationService");
const Officer = require("../models/officersModel");
const UserToken = require("../models/fcmTokenModel");
const { simpleParser } = require("mailparser");
const cheerio = require("cheerio");
const fs = require("fs");
const path = require("path");
const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_SECRET_KEY,
});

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

async function uploadBufferToCloudinary(buffer, originalname, contentType) {
  if (!buffer) return null;

  const filename = originalname || `attachment-${Date.now()}`;
  const extension = path.extname(filename).replace(".", "").toLowerCase();
  const publicId = `${Date.now()}_${path.basename(filename, path.extname(filename))}`;

  const uploadData = `data:${contentType || "application/octet-stream"};base64,${Buffer.isBuffer(buffer)
    ? buffer.toString("base64")
    : Buffer.from(buffer, "binary").toString("base64")}`;

  const options = {
    folder: "uploads",
    resource_type: "auto",
    public_id: publicId,
  };

  if (extension) {
    options.format = ["jfif", "pjpeg", "pjp"].includes(extension) ? "jpg" : extension;
  }

  return cloudinary.uploader.upload(uploadData, options);
}

async function normalizeFileAttachment(file) {
  if (!file) return null;

  const name = file.originalname || file.filename || file.name || "attachment";
  const contentType = file.mimetype || file.contentType || file.type || "application/octet-stream";
  let url = file.path || file.secure_url || file.url || null;

  if (!url && file.buffer) {
    const uploaded = await uploadBufferToCloudinary(file.buffer, name, contentType);
    url = uploaded?.secure_url || uploaded?.url || null;
  }

  return {
    name,
    contentType,
    url,
  };
}

async function normalizeParsedAttachment(attachment) {
  if (!attachment) return null;
  const content = attachment.content;
  if (!content) return null;

  const name = attachment.filename || attachment.name || "attachment";
  const contentType = attachment.contentType || attachment.type || "application/octet-stream";
  let url = attachment.url || null;

  if (!url) {
    const buffer = Buffer.isBuffer(content)
      ? content
      : Buffer.from(content, "binary");

    const uploaded = await uploadBufferToCloudinary(buffer, name, contentType);
    url = uploaded?.secure_url || uploaded?.url || null;
  }

  return {
    name,
    contentType,
    url,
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
        ? (
          await Promise.all(
            parsed.attachments.map(normalizeParsedAttachment)
          )
        ).filter(Boolean)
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

    console.log(
      "ATTACHMENTS =>",
      JSON.stringify(allAttachments, null, 2)
    );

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

    const rawCc = body.cc || extractHeader(rawEmail, "Cc") || "";
    const parsedCc = typeof rawCc === "string"
      ? rawCc.split(",").map((email) => email.trim()).filter(Boolean)
      : (Array.isArray(rawCc) ? rawCc : []);

    const parsedTo = typeof to === "string"
      ? to.split(",").map((email) => email.trim()).filter(Boolean)
      : (Array.isArray(to) ? to : []);

    const inboundParticipants = [from, process.env.SENDGRID_SENDER_EMAIL, ...parsedTo].filter(Boolean);

    if (!thread) {
      thread = await EmailThread.create({
        subject,
        participants: [...new Set(inboundParticipants)],
        cc: [...new Set(parsedCc)],
        contextId: contextId || null,
        contextModel: body.contextModel || null,
        notificationLinkType: body.notificationLinkType || null,
      });
    } else {
      const updatedParticipants = [...new Set([...(thread.participants || []), ...inboundParticipants])];
      const updatedCc = [...new Set([...(thread.cc || []), ...parsedCc])];
      thread.participants = updatedParticipants;
      thread.cc = updatedCc;
    }

    const finalContextId = contextId || (thread && thread.contextId) || null;

    const message = await EmailMessage.create({
      thread: thread._id,
      contextId: finalContextId,
      contextModel: thread.contextModel,
      notificationLinkType: thread.notificationLinkType,
      from,
      to: parsedTo,
      cc: parsedCc,
      subject,
      text,
      html,
      attachments: allAttachments,
      direction: "inbound",
      messageId,
      inReplyTo,
      references,
    });

    thread.lastMessageAt = new Date();
    thread.lastMessageId = messageId;

    await thread.save();

    let roles = [];

    switch (thread.contextModel) {
      case "Officer":
      case "Individual":
        roles = ["admin", "superadmin"];
        break;

      case "Quote":
      case "QuoteIndividual":
        roles = ["leadAdmin"];
        break;

      case "Job":
      case "JobIndividual":
        roles = ["jobAdmin"];
        break;

      default:
        roles = [];
    }

    if (roles.length) {
      const admins = await Officer.find({
        role: { $in: roles },
      }).select("_id");

      const adminIds = admins.map(admin => admin._id);

      const adminTokens = await UserToken.find({
        userId: { $in: adminIds },
      });

      const tokensList = adminTokens
        .map(token => token.fcmToken)
        .filter(Boolean);

      if (tokensList.length) {

        const title = `📧 New Email Received`;

        const bodyText =
          `${from || "Someone"} sent an email${subject ? `: ${subject}` : ""
          }`;

        const dataPayload = {
          type: "email_received",
          contextModel: thread.contextModel,
          contextId: thread.contextId?.toString(),
          threadId: thread._id.toString(),
          messageId: message._id.toString(),
          from,
          subject,
        };

        const linkType = thread.notificationLinkType;

        let link = "";

        switch (linkType) {
          case "Officer":
            link = `https://officer-apps.vercel.app/officers/manage-officers?open=${thread.contextId}`;
            break;

          case "Client":
            link = `https://officer-apps.vercel.app/clients-site?open=${thread.contextId}`;
            break;

          case "Individual":
            link = `https://officer-apps.vercel.app/officers/email-threads?open=${thread._id}`;
            break;

          case "Quote":
            link = `https://sbg-leads-panel.vercel.app/quote-submissions?open=${thread.contextId}`;
            break;

          case "Job":
            link = `https://sbg-job-requests-panel.vercel.app/job-quotes?open=${thread.contextId}`;
            break;

          case "PhoneCall":
            link = `https://sbg-leads-panel.vercel.app/phone-call-leads?open=${thread.contextId}`;
            break;

          case "EmailEnquiry":
            link = `https://sbg-leads-panel.vercel.app/email-enquiry-leads?open=${thread.contextId}`;
            break;

          case "OpenEmail":
            link = `https://sbg-leads-panel.vercel.app/open-emails-leads?open=${thread.contextId}`;
            break;

          case "SentEmail":
            link = `https://sbg-leads-panel.vercel.app/sent-email-leads?open=${thread.contextId}`;
            break;

          case "JobIndividual":
            link = `https://sbg-job-requests-panel.vercel.app/email-threads?open=${thread._id}`;
            break;

          case "QuoteIndividual":
            link = `https://sbg-leads-panel.vercel.app/email-threads?open=${thread._id}`;
            break;
        }

        await NotificationService.sendToTokens(
          tokensList,
          title,
          bodyText,
          dataPayload,
          link
        );
      }
    }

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