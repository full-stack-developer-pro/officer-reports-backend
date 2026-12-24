const mongoose = require('mongoose');
const socketIO = require('socket.io');
const ClockInOut = require('../models/clockInOutModel');
const Chat = require('../models/chatModel');
const GroupChat = require("../models/groupChatModel");
const GroupChatMessage = require("../models/groupChatMessageModel");
const jwt = require("jsonwebtoken");
const User = require("../models/officersModel");
const ActiveSession = require('../models/activeStatusModel');
const roleChat = require("./roleChatService");
const groupChat = require("./groupChatService");
const NotificationService = require("./notificationService");
const ROLE_CHAT_NOTIFICATION_LINK = process.env.ROLE_CHAT_NOTIFICATION_LINK || "https://sbg-activity-panel.vercel.app/chat";

const getNotificationLinkByRole = (role) => {
  if (role === "officer") {
    return "https://officer-panel.vercel.app/dashboard/chat";
  }
  if (role === "admin" || role === "superadmin") {
    return "https://officer-apps.vercel.app/chat";
  }
  if (
    role === "leadAdmin" ||
    role === "marketing" ||
    role === "salesperson" ||
    role === "operations"
  ) {
    return "https://sbg-leads-panel.vercel.app/chat";
  }
  return ROLE_CHAT_NOTIFICATION_LINK;
};

async function sendRoleChatPushNotification({
  sender,
  recipient,
  recipientId,
  messageId,
  isFile,
}) {
  const senderName =
    [sender.firstName, sender.lastName].filter(Boolean).join(" ") ||
    sender.userName ||
    "A user";
  const notificationLink = getNotificationLinkByRole(recipient?.role);

  try {
    await NotificationService.sendToMultipleUsers(
      [recipientId],
      `New message from ${senderName}`,
      isFile ? "Sent you a file." : "Sent you a message.",
      {
        type: "role_chat",
        messageId: messageId.toString(),
        peerId: sender._id.toString(),
        messageType: isFile ? "file" : "text",
      },
      notificationLink
    );
  } catch (error) {
    console.error("Error sending role chat push notification:", error);
  }
}

async function sendGroupChatPushNotification({
  group,
  sender,
  messageId,
  isFile,
}) {
  const recipientIds = group.members
    .map((memberId) => memberId.toString())
    .filter((memberId) => memberId !== sender._id.toString());

  if (!recipientIds.length) return;

  const senderName =
    [sender.firstName, sender.lastName].filter(Boolean).join(" ") ||
    sender.userName ||
    "A user";

  try {
    await NotificationService.sendToMultipleUsers(
      recipientIds,
      `${senderName} in ${group.name}`,
      isFile ? "Sent a file." : "Sent a message.",
      {
        type: "group_chat",
        groupId: group._id.toString(),
        messageId: messageId.toString(),
        messageType: isFile ? "file" : "text",
      },
      ROLE_CHAT_NOTIFICATION_LINK
    );
  } catch (error) {
    console.error("Error sending group chat push notification:", error);
  }
}

class SocketService {
  constructor(server) {
    this.io = socketIO(server, {
      cors: {
        origin: [
          "https://officer-panel.vercel.app",
          "https://officer-apps.vercel.app",
          "https://sbg-activity-panel.vercel.app",
          "https://sbg-leads-panel.vercel.app"
        ],
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
      }
    });

    this.activeOfficers = new Map();
    this.setupSocketEvents();
  }

  setupSocketEvents() {

    this.io.use(async (socket, next) => {
      const providedToken = socket.handshake.auth?.token;

      if (!providedToken || typeof providedToken !== "string") {
        return next();
      }

      try {
        const token = providedToken.replace(/^Bearer\s+/i, "");
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded._id).select("_id role isActive");

        if (!user || user.isActive === false) {
          socket.roleChatAuthError = "Authenticated user not found or inactive.";
          return next();
        }

        socket.user = {
          id: user._id.toString(),
          role: user.role,
        };
        return next();
      } catch (error) {
        socket.roleChatAuthError = "Invalid authentication token.";
        return next();
      }
    });

    this.io.on('connection', (socket) => {

      if (socket.user?.id) {
        socket.join(`user_${socket.user.id}`);
        socket.join(`user-${socket.user.id}`);
      }

      socket.on('user-join', (userId) => {
        if (userId) {
          socket.join(`user_${userId}`);
          socket.join(`user-${userId}`);
        }
      });

      socket.on('admin-join', () => {
        socket.join('admin-room');
        this.sendActiveOfficersToAdmin();
      });

      socket.on('officer-join', async (officerId) => {
        try {
          if (!officerId) return;

          socket.join(`officer-${officerId}`);
          socket.join(`room_${officerId}`);
          this.activeOfficers.set(officerId, socket.id);

          const activeSession = await ActiveSession.findOne({
            userId: officerId,
            isActive: true
          })
            .populate('userId')
            .populate('clientSiteId')
            .populate('clockInOutId');

          if (!activeSession) return;

          this.io.to('admin-room').emit('officer-clocked-in-live', {
            officerId,
            officerName: activeSession.userId.firstName,
            siteName: activeSession.clientSiteId.siteName,
            clockInTime: activeSession.clockInOutId?.inDate,
            location: {
              latitude: activeSession.clockInOutId?.latitude,
              longitude: activeSession.clockInOutId?.longitude
            },
            socketId: socket.id
          });

        } catch (error) {
          console.error('Error in officer-join:', error);
        }
      });

      socket.on('request-shift-handover', (payload) => {
        try {
          const {
            incomingOfficerId,
            outgoingOfficerId,
            siteId,
            post,
            clockInType,
            startShiftData,
            incomingOfficerName,
            outgoingOfficerName
          } = payload || {};

          if (!incomingOfficerId || !outgoingOfficerId) {
            socket.emit('shift-handover-error', {
              success: false,
              message: 'incomingOfficerId and outgoingOfficerId are required'
            });
            return;
          }

          const handoverPayload = {
            incomingOfficerId,
            incomingOfficerName,
            outgoingOfficerId,
            outgoingOfficerName,
            siteId,
            post,
            clockInType,
            startShiftData
          };

          this.io.to(`room_${outgoingOfficerId}`).emit('receive-shift-handover-request', handoverPayload);
          this.io.to(`room_${incomingOfficerId}`).emit('shift-handover-request-sent', handoverPayload);
        } catch (error) {
          console.error('Error sending shift handover request:', error);
          socket.emit('shift-handover-error', {
            success: false,
            message: 'Failed to send shift handover request'
          });
        }
      });

      socket.on('respond-shift-handover', (payload) => {
        try {
          const {
            incomingOfficerId,
            outgoingOfficerId,
            accepted,
            reason,
            siteId,
            post,
            clockInType,
            startShiftData,
            incomingOfficerName,
            outgoingOfficerName
          } = payload || {};

          if (!incomingOfficerId || !outgoingOfficerId) {
            socket.emit('shift-handover-error', {
              success: false,
              message: 'incomingOfficerId and outgoingOfficerId are required'
            });
            return;
          }

          const responsePayload = {
            incomingOfficerId,
            incomingOfficerName,
            outgoingOfficerId,
            outgoingOfficerName,
            siteId,
            post,
            clockInType,
            accepted,
            reason,
            startShiftData
          };

          this.io.to(`room_${incomingOfficerId}`).emit('receive-shift-handover-response', responsePayload);
          this.io.to(`room_${outgoingOfficerId}`).emit('shift-handover-response-sent', responsePayload);
        } catch (error) {
          console.error('Error sending shift handover response:', error);
          socket.emit('shift-handover-error', {
            success: false,
            message: 'Failed to send shift handover response'
          });
        }
      });

      // location update events

      socket.on('update-location', async (data) => {
        try {

          const session = await ActiveSession.findOne({
            userId: data.officerId,
            isActive: true
          });

          if (!session) return;

          await ClockInOut.findByIdAndUpdate(
            session.clockInOutId,
            {
              latitude: data.latitude,
              longitude: data.longitude
            }
          );

          this.io.to('admin-room').emit('officer-location-updated', data);

        } catch (error) {
          console.error('Error updating location:', error);
        }
      });

      //chat events for messages

      socket.on("admin-chat-join", () => {
        socket.join("admin-room");
      });

      socket.on("officer-chat-join", (officerId) => {
        socket.join(`chat-officer-${officerId}`);
      });

      socket.on("officer-send-message", async (data) => {
        const { officerId, adminId, message } = data;

        const payload = {
          from: officerId,
          to: adminId,
          message,
        };

        await Chat.create(payload);

        this.io.to("admin-room").emit("receive-officer-message", payload);
      });

      socket.on("admin-send-message", async (data) => {
        const { officerId, adminId, message } = data;

        const payload = {
          from: adminId,
          to: officerId,
          message,
        };

        await Chat.create(payload);

        this.io
          .to(`chat-officer-${officerId}`)
          .emit("receive-admin-message", payload);

        socket.emit("admin-message-sent", payload);
      });

      // file transfer events

      socket.on("officer-send-file", async (data) => {
        const { officerId, adminId, file } = data;

        const payload = {
          from: officerId,
          to: adminId,
          file
        };

        await Chat.create(payload);

        this.io.to("admin-room").emit("receive-officer-file", payload);
      });

      socket.on("admin-send-file", async (data) => {
        const { officerId, adminId, file } = data;

        const payload = {
          from: adminId,
          to: officerId,
          file
        };

        await Chat.create(payload);

        this.io.to(`chat-officer-${officerId}`).emit("receive-admin-file", payload);

        socket.emit("admin-file-sent", payload);
      });

      // mark messages as read event

      socket.on("mark-messages-read", async ({ fromUserId, toUserId }) => {
        try {
          if (!fromUserId || !toUserId) return;

          await Chat.updateMany(
            {
              from: fromUserId,
              to: toUserId,
              isRead: false
            },
            {
              $set: {
                isRead: true,
              }
            }
          );

          this.io.to(`chat-officer-${fromUserId}`).emit("messages-read", {
            from: fromUserId,
            to: toUserId
          });

        } catch (error) {
          console.error("Error marking messages as read:", error);
        }
      });

      socket.on("role-chat:join", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("role-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for role chat.",
            });
            return;
          }

          const { peerId } = payload || {};
          await roleChat.getParticipants(socket.user.id, peerId);
          socket.join(roleChat.getConversationRoom(socket.user.id, peerId));
        } catch (error) {
          if (!error.status) {
            console.error("Error joining role chat:", error);
          }
          socket.emit("role-chat:error", {
            message: error.status ? error.message : "Unable to join this chat.",
          });
        }
      });

      socket.on("role-chat:send-message", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("role-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for role chat.",
            });
            return;
          }

          const { peerId, message } = payload || {};
          if (typeof message !== "string" || !message.trim()) {
            socket.emit("role-chat:error", {
              message: "A non-empty message is required.",
            });
            return;
          }

          const { firstUser: sender, secondUser: recipient } =
            await roleChat.getParticipants(socket.user.id, peerId);
          const savedMessage = await Chat.create({
            from: socket.user.id,
            to: peerId,
            message: message.trim(),
          });
          const populatedMessage = await Chat.findById(savedMessage._id)
            .populate("from to", "firstName lastName userName role");

          const room = roleChat.getConversationRoom(socket.user.id, peerId);

          this.io
            .to(room)
            .to(`user_${peerId}`)
            .to(`user-${peerId}`)
            .to(`user_${socket.user.id}`)
            .to(`user-${socket.user.id}`)
            .emit("role-chat:message", populatedMessage || savedMessage);

          await sendRoleChatPushNotification({
            sender,
            recipient,
            recipientId: peerId,
            messageId: savedMessage._id,
            isFile: false,
          });
        } catch (error) {
          if (!error.status) {
            console.error("Error sending role chat message:", error);
          }
          socket.emit("role-chat:error", {
            message: error.status ? error.message : "Unable to send message.",
          });
        }
      });

      socket.on("role-chat:send-file", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("role-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for role chat.",
            });
            return;
          }

          const { peerId, file } = payload || {};
          if (typeof file !== "string" || !file.trim()) {
            socket.emit("role-chat:error", {
              message: "A file URL is required.",
            });
            return;
          }

          const { firstUser: sender, secondUser: recipient } =
            await roleChat.getParticipants(socket.user.id, peerId);
          const savedMessage = await Chat.create({
            from: socket.user.id,
            to: peerId,
            file: file.trim(),
          });
          const populatedMessage = await Chat.findById(savedMessage._id)
            .populate("from to", "firstName lastName userName role");

          const room = roleChat.getConversationRoom(socket.user.id, peerId);

          this.io
            .to(room)
            .to(`user_${peerId}`)
            .to(`user-${peerId}`)
            .to(`user_${socket.user.id}`)
            .to(`user-${socket.user.id}`)
            .emit("role-chat:message", populatedMessage || savedMessage);

          await sendRoleChatPushNotification({
            sender,
            recipient,
            recipientId: peerId,
            messageId: savedMessage._id,
            isFile: true,
          });
        } catch (error) {
          if (!error.status) {
            console.error("Error sending role chat file:", error);
          }
          socket.emit("role-chat:error", {
            message: error.status ? error.message : "Unable to send file.",
          });
        }
      });

      socket.on("role-chat:mark-read", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("role-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for role chat.",
            });
            return;
          }

          const { peerId } = payload || {};
          await roleChat.getParticipants(socket.user.id, peerId);
          await Chat.updateMany(
            {
              from: peerId,
              to: socket.user.id,
              isRead: false,
            },
            { $set: { isRead: true } }
          );

          this.io
            .to(roleChat.getConversationRoom(socket.user.id, peerId))
            .to(`user_${peerId}`)
            .to(`user-${peerId}`)
            .to(`user_${socket.user.id}`)
            .to(`user-${socket.user.id}`)
            .emit("role-chat:messages-read", {
              from: peerId,
              to: socket.user.id,
            });
        } catch (error) {
          if (!error.status) {
            console.error("Error marking role chat messages as read:", error);
          }
          socket.emit("role-chat:error", {
            message: error.status ? error.message : "Unable to mark messages as read.",
          });
        }
      });

      socket.on("group-chat:join", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("group-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for group chat.",
            });
            return;
          }

          const group = await groupChat.getGroupForMember(
            payload.groupId,
            socket.user.id
          );
          socket.join(`group-chat:${group._id}`);
          socket.emit("group-chat:joined", { groupId: group._id.toString() });
        } catch (error) {
          if (!error.status) {
            console.error("Error joining group chat:", error);
          }
          socket.emit("group-chat:error", {
            message: error.status ? error.message : "Unable to join this group chat.",
          });
        }
      });

      socket.on("group-chat:leave", (payload = {}) => {
        if (payload.groupId) {
          socket.leave(`group-chat:${payload.groupId}`);
        }
      });

      socket.on("group-chat:send-message", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("group-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for group chat.",
            });
            return;
          }

          const { groupId, message } = payload;
          if (typeof message !== "string" || !message.trim()) {
            socket.emit("group-chat:error", {
              message: "A non-empty message is required.",
            });
            return;
          }
          if (message.trim().length > 10000) {
            socket.emit("group-chat:error", {
              message: "Messages cannot exceed 10000 characters.",
            });
            return;
          }

          const group = await groupChat.getGroupForMember(groupId, socket.user.id);
          const savedMessage = await GroupChatMessage.create({
            groupId: group._id,
            from: socket.user.id,
            message: message.trim(),
            readBy: [socket.user.id],
          });
          await GroupChat.updateOne(
            { _id: group._id },
            { $max: { lastMessageAt: savedMessage.createdAt } }
          );
          const populatedMessage = await GroupChatMessage.findById(savedMessage._id)
            .populate("from", "firstName lastName userName role");

          this.io
            .to(`group-chat:${group._id}`)
            .emit("group-chat:message", populatedMessage || savedMessage);

          const sender = await User.findById(socket.user.id)
            .select("_id firstName lastName userName");
          if (sender) {
            await sendGroupChatPushNotification({
              group,
              sender,
              messageId: savedMessage._id,
              isFile: false,
            });
          }
        } catch (error) {
          if (!error.status) {
            console.error("Error sending group chat message:", error);
          }
          socket.emit("group-chat:error", {
            message: error.status ? error.message : "Unable to send group message.",
          });
        }
      });

      socket.on("group-chat:send-file", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("group-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for group chat.",
            });
            return;
          }

          const { groupId, file } = payload;
          if (typeof file !== "string" || !file.trim()) {
            socket.emit("group-chat:error", {
              message: "A file URL is required.",
            });
            return;
          }

          const group = await groupChat.getGroupForMember(groupId, socket.user.id);
          const savedMessage = await GroupChatMessage.create({
            groupId: group._id,
            from: socket.user.id,
            file: file.trim(),
            readBy: [socket.user.id],
          });
          await GroupChat.updateOne(
            { _id: group._id },
            { $max: { lastMessageAt: savedMessage.createdAt } }
          );
          const populatedMessage = await GroupChatMessage.findById(savedMessage._id)
            .populate("from", "firstName lastName userName role");

          this.io
            .to(`group-chat:${group._id}`)
            .emit("group-chat:message", populatedMessage || savedMessage);

          const sender = await User.findById(socket.user.id)
            .select("_id firstName lastName userName");
          if (sender) {
            await sendGroupChatPushNotification({
              group,
              sender,
              messageId: savedMessage._id,
              isFile: true,
            });
          }
        } catch (error) {
          if (!error.status) {
            console.error("Error sending group chat file:", error);
          }
          socket.emit("group-chat:error", {
            message: error.status ? error.message : "Unable to send group file.",
          });
        }
      });

      socket.on("group-chat:mark-read", async (payload = {}) => {
        try {
          if (!socket.user) {
            socket.emit("group-chat:error", {
              message:
                socket.roleChatAuthError ||
                "Authentication is required for group chat.",
            });
            return;
          }

          const group = await groupChat.getGroupForMember(
            payload.groupId,
            socket.user.id
          );
          const result = await GroupChatMessage.updateMany(
            {
              groupId: group._id,
              from: { $ne: socket.user.id },
              readBy: { $ne: socket.user.id },
            },
            { $addToSet: { readBy: socket.user.id } }
          );

          this.io
            .to(`group-chat:${group._id}`)
            .emit("group-chat:messages-read", {
              groupId: group._id.toString(),
              userId: socket.user.id,
              modifiedCount: result.modifiedCount,
            });
        } catch (error) {
          if (!error.status) {
            console.error("Error marking group messages as read:", error);
          }
          socket.emit("group-chat:error", {
            message: error.status ? error.message : "Unable to mark group messages as read.",
          });
        }
      });

      socket.on('disconnect', () => {
        this.handleOfficerDisconnect(socket.id);
      });
    });
  }

  handleOfficerDisconnect(socketId) {
    for (const [officerId, oSocketId] of this.activeOfficers.entries()) {
      if (oSocketId === socketId) {
        this.activeOfficers.delete(officerId);
        this.io.to('admin-room').emit('officer-disconnected', { officerId });
        break;
      }
    }
  }

  async sendActiveOfficersToAdmin() {
    try {

      const activeSessions = await ActiveSession.find({
        isActive: true
      })
        .populate('userId', 'firstName')
        .populate('clientSiteId', 'siteName geofenceCenter')
        .populate('clockInOutId');

      const activeOfficersData = activeSessions
        .filter(session => session.userId)
        .map(session => ({
          officerId: session.userId._id,
          officerName: session.userId.firstName,
          siteName: session.clientSiteId?.siteName,
          siteLocation: session.clientSiteId?.geofenceCenter,
          clockInTime: session.clockInOutId?.inDate,
          currentLocation: {
            latitude: session.clockInOutId?.latitude,
            longitude: session.clockInOutId?.longitude
          }
        }));

      this.io.to('admin-room').emit('active-officers-list', activeOfficersData);

    } catch (error) {
      console.error('Error sending active officers:', error);
    }
  }

  async notifyOfficerClockOut(officerId) {
    this.activeOfficers.delete(officerId);
    this.io.to('admin-room').emit('officer-clocked-out-live', { officerId });
  }

  getIO() {
    return this.io;
  }
}

module.exports = SocketService;

module.exports.getChatBetweenUsers = async (req, res) => {
  try {
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({
        success: false,
        message: "from and to are required"
      });
    }

    const messages = await Chat.find({
      $or: [
        { from, to },
        { from: to, to: from }
      ]
    })
      .sort({ createdAt: 1 })
      .populate("from to", "firstName lastName userName");

    return res.status(200).json({
      success: true,
      messages
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: err.message
    });
  }
};

module.exports.fileSend = async (req, res) => {
  try {
    return res.status(200).json({
      url: req.file.path,
    });
  } catch (err) {
    return res.status(500).json({ message: "File upload failed, Internal Server Error" });
  }
};

module.exports.getRoleChatMessages = async (req, res) => {
  try {
    const { peerId } = req.params;
    const { page, limit } = req.query;
    await roleChat.getParticipants(req.info._id, peerId);

    const filter = {
      $or: [
        { from: req.info._id, to: peerId },
        { from: peerId, to: req.info._id },
      ],
    };

    const totalMessages = await Chat.countDocuments(filter);

    if (limit) {
      const limitNum = Math.max(1, parseInt(limit, 10) || 40);
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const skip = (pageNum - 1) * limitNum;

      const rawMessages = await Chat.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("from to", "firstName lastName userName role")
        .lean();

      const messages = rawMessages.reverse();
      const hasMore = skip + rawMessages.length < totalMessages;

      return res.status(200).json({
        success: true,
        messages,
        pagination: {
          total: totalMessages,
          page: pageNum,
          limit: limitNum,
          hasMore,
          totalPages: Math.ceil(totalMessages / limitNum),
        },
      });
    }

    const messages = await Chat.find(filter)
      .sort({ createdAt: 1 })
      .populate("from to", "firstName lastName userName role");

    return res.status(200).json({
      success: true,
      messages,
      pagination: {
        total: totalMessages,
        page: 1,
        limit: totalMessages,
        hasMore: false,
        totalPages: 1,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Error fetching role chat messages:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

module.exports.getUnreadCounts = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.info._id);

    const conversations = await Chat.aggregate([
      {
        $match: {
          $or: [{ from: userId }, { to: userId }]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ["$from", userId] }, "$to", "$from"]
          },
          lastMessage: { $first: "$message" },
          lastFile: { $first: "$file" },
          lastCreatedAt: { $first: "$createdAt" },
          lastSender: { $first: "$from" },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ["$to", userId] }, { $eq: ["$isRead", false] }] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $sort: { lastCreatedAt: -1 }
      }
    ]);

    const peerIds = conversations.map((c) => c._id).filter(Boolean);
    const activePeers = peerIds.length
      ? await User.find({
          _id: { $in: peerIds },
          isActive: { $ne: false },
        })
          .select("_id")
          .lean()
      : [];
    const activePeerSet = new Set(activePeers.map((u) => u._id.toString()));

    let totalUnread = 0;
    const unreadMap = {};
    const conversationsMap = {};

    conversations.forEach((item) => {
      const peerIdStr = item._id.toString();
      if (!activePeerSet.has(peerIdStr)) return;
      totalUnread += item.unreadCount || 0;
      unreadMap[peerIdStr] = item.unreadCount || 0;
      conversationsMap[peerIdStr] = {
        lastMessage: item.lastMessage || (item.lastFile ? "Attachment" : ""),
        lastFile: item.lastFile || null,
        lastCreatedAt: item.lastCreatedAt,
        lastSender: item.lastSender ? item.lastSender.toString() : null,
        unreadCount: item.unreadCount || 0,
      };
    });

    return res.status(200).json({
      success: true,
      totalUnread,
      unreadMap,
      conversations: conversationsMap,
    });
  } catch (error) {
    console.error("Error fetching unread counts:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};