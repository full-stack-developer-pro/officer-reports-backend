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
    data: sanitizeNotificationData({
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
    notification: {
      title,
      body,
    },
    data: sanitizeNotificationData({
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

  const response = await admin.messaging().sendEachForMulticast(message);

  if (response.failureCount) {
    response.responses.forEach((result, index) => {
      if (!result.success) {
        const token = tokens[index];
        console.error("FCM multicast sendToMultipleUsers failed:", {
          token,
          error: result.error?.code || result.error?.message,
          message: result.error?.message,
        });
        if (
          result.error?.code === "messaging/invalid-registration-token" ||
          result.error?.code === "messaging/registration-token-not-registered"
        ) {
          UserToken.deleteMany({ fcmToken: token }).catch((err) =>
            console.error("Failed to delete invalid FCM token:", err)
          );
        }
      }
    });
  }

  return response;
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

  const finalLink = link || process.env.DEFAULT_NOTIFICATION_LINK || "";

  const message = {
    tokens: uniqueTokens,
    notification: {
      title,
      body,
    },
    data: sanitizeNotificationData({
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

  const response = await admin.messaging().sendEachForMulticast(message);

  console.log(
    `Notification sent: ${response.successCount} successful, ${response.failureCount} failed.`
  );

  if (response.failureCount) {
    response.responses.forEach((result, index) => {
      if (!result.success) {
        const token = uniqueTokens[index];
        console.error("FCM multicast sendToTokens failed:", {
          token,
          error: result.error?.code || result.error?.message,
          message: result.error?.message,
        });
        if (
          result.error?.code === "messaging/invalid-registration-token" ||
          result.error?.code === "messaging/registration-token-not-registered"
        ) {
          UserToken.deleteMany({ fcmToken: token }).catch((err) =>
            console.error("Failed to delete invalid FCM token:", err)
          );
        }
      }
    });
  }

  return response;
};

const sanitizeNotificationData = (data = {}) => {
  const reservedKeys = new Set([
    "to",
    "token",
    "tokens",
    "condition",
    "topic",
    "notification",
    "android",
    "apns",
    "webpush",
    "fcmOptions",
    "messageId",
    "ttl",
    "priority",
    "restrictedPackageName",
    "collapseKey",
    "contentAvailable",
    "mutableContent",
    "timeToLive",
    "dryRun",
    "from",
  ]);

  const result = {};

  for (const key in data) {
    if (!reservedKeys.has(key)) {
      result[key] = String(data[key]);
    } else {
      result[`data_${key}`] = String(data[key]);
    }
  }

  return result;
};

module.exports = {
  createNotification,
  sendToUser,
  sendToMultipleUsers,
  sendToTokens,
  sanitizeNotificationData,
};
