const UserToken = require("../models/fcmTokenModel");
const Notification = require("../models/notificationModel");
const { admin } = require("./firebaseAdmin");

const createNotification = async (data) => {
  try {
    await Notification.create(data);
  } catch (err) {
    console.error("Notification Save Error:", err);
  }
};

const sendToUser = async (userId, title, body, data = {}, link = null) => {
  const userToken = await UserToken.findOne({ userId });

  if (!userToken || !userToken.fcmToken) {
    throw new Error(`No FCM token found for user ${userId}`);
  }

  const finalLink =
    link ||
    process.env.DEFAULT_NOTIFICATION_LINK ||
    "https://officer-apps.vercel.app/";

  const message = {
    token: userToken.fcmToken,
    data: stringifyData({
      ...data,
      title,
      body,
      link: finalLink,
    }),
    webpush: {
      fcmOptions: {
        link: finalLink,
      },
    },
  };

  return await admin.messaging().send(message);
};

const sendToMultipleUsers = async (
  userIds = [],
  title,
  body,
  data = {},
  link = null,
) => {
  const tokensData = await UserToken.find({
    userId: { $in: userIds },
  });

  // Deduplicate tokens to avoid sending multiple notifications to the same device
  const tokens = [...new Set(tokensData.map((t) => t.fcmToken).filter(Boolean))];

  if (!tokens.length) return;

  const finalLink =
    link ||
    process.env.DEFAULT_NOTIFICATION_LINK ||
    "https://officer-apps.vercel.app/";

  const message = {
    tokens,
    data: stringifyData({
      ...data,
      title,
      body,
      link: finalLink,
    }),
    webpush: {
      fcmOptions: {
        link: finalLink,
      },
    },
  };

  return await admin.messaging().sendEachForMulticast(message);
};

const sendToTokens = async (
  tokens = [],
  title,
  body,
  data = {},
  link = null,
) => {
  const uniqueTokens = [...new Set(tokens.filter(Boolean))];
  
  if (!uniqueTokens.length) return;

  const finalLink =
    link ||
    process.env.DEFAULT_NOTIFICATION_LINK ||
    "https://officer-apps.vercel.app/";

  const message = {
    tokens: uniqueTokens,
    data: stringifyData({
      ...data,
      title,
      body,
      link: finalLink,
    }),
    webpush: {
      fcmOptions: {
        link: finalLink,
      },
    },
  };

  console.log("Sending notification with message payload:", message);

  const response = await admin.messaging().sendEachForMulticast(message);

  console.log(
    `Notification sent: ${response.successCount} successful, ${response.failureCount} failed.`,
  );

  return response;
};

const stringifyData = (data) => {
  const result = {};
  for (const key in data) {
    result[key] = String(data[key]);
  }
  return result;
};

module.exports = {
  createNotification,
  sendToUser,
  sendToMultipleUsers,
  sendToTokens,
};
