const mongoose = require("mongoose");
const Officer = require("../models/officersModel");
const GroupChat = require("../models/groupChatModel");
const GroupChatMessage = require("../models/groupChatMessageModel");
const groupChat = require("../services/groupChatService");

const userFields = "firstName lastName userName role";

const requireLeadAdmin = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw groupChat.createError(401, "Authentication is required.");
  }

  const user = await Officer.findById(userId).select("_id role isActive");
  if (!user || user.isActive === false) {
    throw groupChat.createError(401, "Authenticated user was not found or is inactive.");
  }
  if (user.role !== "leadAdmin") {
    throw groupChat.createError(403, "Only leadAdmin users can manage group chats.");
  }

  return user;
};

const sendError = (res, error, context) => {
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }

  console.error(context, error);
  return res.status(500).json({
    success: false,
    message: "Internal Server Error.",
  });
};

module.exports.createGroup = async (req, res) => {
  try {
    const user = await requireLeadAdmin(req.info._id);
    const { name, memberIds = [] } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      throw groupChat.createError(400, "A group name is required.");
    }
    if (name.trim().length > 100) {
      throw groupChat.createError(400, "Group names cannot exceed 100 characters.");
    }

    const resolvedMemberIds = await groupChat.resolveMemberIds(memberIds, user._id);
    const group = await GroupChat.create({
      name: name.trim(),
      createdBy: user._id,
      members: [user._id, ...resolvedMemberIds],
    });

    const populatedGroup = await GroupChat.findById(group._id)
      .populate("createdBy", userFields)
      .populate("members", userFields);

    return res.status(201).json({
      success: true,
      message: "Group chat created successfully.",
      data: populatedGroup,
    });
  } catch (error) {
    return sendError(res, error, "Error creating group chat:");
  }
};

module.exports.getGroups = async (req, res) => {
  try {
    const groups = await GroupChat.find({ members: req.info._id })
      .populate("createdBy", userFields)
      .populate("members", userFields)
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .lean();

    if (!groups.length) {
      return res.status(200).json({
        success: true,
        data: [],
        totalUnread: 0,
      });
    }

    const groupIds = groups.map((group) => group._id);
    const userId = new mongoose.Types.ObjectId(req.info._id);
    const [latestMessages, unreadCounts] = await Promise.all([
      GroupChatMessage.aggregate([
        { $match: { groupId: { $in: groupIds } } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: "$groupId",
            message: { $first: "$message" },
            file: { $first: "$file" },
            from: { $first: "$from" },
            createdAt: { $first: "$createdAt" },
          },
        },
      ]),
      GroupChatMessage.aggregate([
        {
          $match: {
            groupId: { $in: groupIds },
            from: { $ne: userId },
            readBy: { $ne: userId },
          },
        },
        { $group: { _id: "$groupId", count: { $sum: 1 } } },
      ]),
    ]);

    const latestByGroup = new Map(
      latestMessages.map((message) => [message._id.toString(), message])
    );
    const unreadByGroup = new Map(
      unreadCounts.map((item) => [item._id.toString(), item.count])
    );
    let totalUnread = 0;

    const data = groups.map((group) => {
      const unreadCount = unreadByGroup.get(group._id.toString()) || 0;
      totalUnread += unreadCount;

      const lastMessage = latestByGroup.get(group._id.toString());
      return {
        ...group,
        unreadCount,
        lastMessage: lastMessage
          ? {
              message: lastMessage.message || (lastMessage.file ? "Attachment" : ""),
              file: lastMessage.file || null,
              from: lastMessage.from,
              createdAt: lastMessage.createdAt,
            }
          : null,
      };
    });

    return res.status(200).json({
      success: true,
      data,
      totalUnread,
    });
  } catch (error) {
    return sendError(res, error, "Error fetching group chats:");
  }
};

module.exports.addMembers = async (req, res) => {
  try {
    const user = await requireLeadAdmin(req.info._id);
    const { groupId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      throw groupChat.createError(400, "A valid group ID is required.");
    }
    const group = await GroupChat.findById(groupId);

    if (!group) {
      throw groupChat.createError(404, "Group not found.");
    }
    if (group.createdBy.toString() !== user._id.toString()) {
      throw groupChat.createError(403, "Only the group creator can add members.");
    }

    const { memberIds } = req.body;
    const resolvedMemberIds = await groupChat.resolveMemberIds(memberIds, user._id);
    if (!resolvedMemberIds.length) {
      throw groupChat.createError(400, "At least one marketing or salesperson member is required.");
    }

    const updatedGroup = await GroupChat.findByIdAndUpdate(
      groupId,
      { $addToSet: { members: { $each: resolvedMemberIds } } },
      { new: true, runValidators: true }
    )
      .populate("createdBy", userFields)
      .populate("members", userFields);

    return res.status(200).json({
      success: true,
      message: "Group members added successfully.",
      data: updatedGroup,
    });
  } catch (error) {
    return sendError(res, error, "Error adding group members:");
  }
};

module.exports.getMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    await groupChat.getGroupForMember(groupId, req.info._id);

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 40));
    const skip = (page - 1) * limit;
    const filter = { groupId };
    const [total, rawMessages] = await Promise.all([
      GroupChatMessage.countDocuments(filter),
      GroupChatMessage.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("from", userFields)
        .populate("readBy", userFields)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      messages: rawMessages.reverse(),
      pagination: {
        total,
        page,
        limit,
        hasMore: skip + rawMessages.length < total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return sendError(res, error, "Error fetching group messages:");
  }
};

module.exports.getUnreadCounts = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.info._id);
    const groupIds = await GroupChat.find({ members: userId }).distinct("_id");

    if (!groupIds.length) {
      return res.status(200).json({
        success: true,
        totalUnread: 0,
        unreadMap: {},
      });
    }

    const unread = await GroupChatMessage.aggregate([
      {
        $match: {
          groupId: { $in: groupIds },
          from: { $ne: userId },
          readBy: { $ne: userId },
        },
      },
      { $group: { _id: "$groupId", count: { $sum: 1 } } },
    ]);

    const unreadMap = Object.fromEntries(
      unread.map((item) => [item._id.toString(), item.count])
    );

    return res.status(200).json({
      success: true,
      totalUnread: Object.values(unreadMap).reduce((total, count) => total + count, 0),
      unreadMap,
    });
  } catch (error) {
    return sendError(res, error, "Error fetching group unread counts:");
  }
};
