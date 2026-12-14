const mongoose = require("mongoose");
const Officer = require("../models/officersModel");

const allowedRoles = new Set([
  "activityadmin",
  "activitysuperadmin",
  "teammember",
  "leadAdmin",
  "marketing",
  "salesperson",
  "operations",
]);

const adminRoles = new Set(["admin", "superadmin"]);

const canChatPair = (firstRole, secondRole) => {
  if (allowedRoles.has(firstRole) && allowedRoles.has(secondRole)) {
    return true;
  }
  if (
    (firstRole === "officer" && adminRoles.has(secondRole)) ||
    (secondRole === "officer" && adminRoles.has(firstRole))
  ) {
    return true;
  }
  if (adminRoles.has(firstRole) && adminRoles.has(secondRole)) {
    return true;
  }
  return false;
};

module.exports.isAllowedRole = (role) =>
  allowedRoles.has(role) || adminRoles.has(role) || role === "officer";

module.exports.getConversationRoom = (firstUserId, secondUserId) => {
  const sortedIds = [String(firstUserId), String(secondUserId)].sort();
  return `role-chat:${sortedIds[0]}:${sortedIds[1]}`;
};

module.exports.getParticipants = async (firstUserId, secondUserId) => {
  if (
    !mongoose.Types.ObjectId.isValid(firstUserId) ||
    !mongoose.Types.ObjectId.isValid(secondUserId) ||
    String(firstUserId) === String(secondUserId)
  ) {
    const error = new Error("Two different valid user IDs are required.");
    error.status = 400;
    throw error;
  }

  const users = await Officer.find({
    _id: { $in: [firstUserId, secondUserId] },
  }).select("_id role firstName lastName userName");

  const usersById = new Map(users.map((user) => [user._id.toString(), user]));
  const firstUser = usersById.get(String(firstUserId));
  const secondUser = usersById.get(String(secondUserId));

  if (!firstUser || !secondUser) {
    const error = new Error("One or both chat users were not found.");
    error.status = 404;
    throw error;
  }

  if (!canChatPair(firstUser.role, secondUser.role)) {
    const error = new Error(
      "Chat is not permitted between these user roles."
    );
    error.status = 403;
    throw error;
  }

  return { firstUser, secondUser };
};
