const mongoose = require("mongoose");
const Officer = require("../models/officersModel");
const GroupChat = require("../models/groupChatModel");

const allowedMemberRoles = new Set(["marketing", "salesperson", "operations"]);

const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getGroupForMember = async (groupId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(groupId)) {
    throw createError(400, "A valid group ID is required.");
  }

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw createError(401, "Authentication is required.");
  }

  const group = await GroupChat.findOne({
    _id: groupId,
    members: userId,
  });

  if (!group) {
    throw createError(404, "Group not found.");
  }

  return group;
};

const resolveMemberIds = async (memberIds, creatorId) => {
  if (!Array.isArray(memberIds)) {
    throw createError(400, "memberIds must be an array.");
  }

  const uniqueIds = [...new Set(memberIds.map((id) => String(id).toLowerCase()))];
  if (uniqueIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
    throw createError(400, "All member IDs must be valid user IDs.");
  }

  const targetIds = uniqueIds.filter(
    (id) => id !== String(creatorId).toLowerCase()
  );
  if (!targetIds.length) return [];

  const users = await Officer.find({
    _id: { $in: targetIds },
    isActive: { $ne: false },
  }).select("_id role");

  if (users.length !== targetIds.length) {
    throw createError(400, "One or more group members were not found or are inactive.");
  }

  if (users.some((user) => !allowedMemberRoles.has(user.role))) {
    throw createError(
      400,
      "Group members must have the marketing, salesperson, or operations role."
    );
  }

  return users.map((user) => user._id);
};

module.exports.createError = createError;
module.exports.getGroupForMember = getGroupForMember;
module.exports.resolveMemberIds = resolveMemberIds;
