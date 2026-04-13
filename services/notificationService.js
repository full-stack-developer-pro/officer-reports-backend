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

module.exports = createNotification;


const sendToUser = async (userId, title, body, data = {}, link = null) => {
  const userToken = await UserToken.findOne({ userId });

  if (!userToken || !userToken.fcmToken) {
    throw new Error(`No FCM token found for user ${userId}`);
  }

  const message = {
    token: userToken.fcmToken,
    notification: { title, body },
    data: stringifyData(data),
    webpush: {
      fcmOptions: {
        link:
          link ||
          process.env.DEFAULT_NOTIFICATION_LINK ||
          "https://officer-apps.vercel.app/",
      },
    },
  };

  return await admin.messaging().send(message);
};

/**
 * Send notification to multiple users (by userIds)
 */
const sendToMultipleUsers = async (
  userIds = [],
  title,
  body,
  data = {},
  link = null
) => {
  const tokensData = await UserToken.find({
    userId: { $in: userIds },
  });

  const tokens = tokensData
    .map((t) => t.fcmToken)
    .filter(Boolean);

  if (!tokens.length) return;

  const message = {
    tokens,
    notification: { title, body },
    data: stringifyData(data),
    webpush: {
      fcmOptions: {
        link:
          link ||
          process.env.DEFAULT_NOTIFICATION_LINK ||
          "https://officer-apps.vercel.app/",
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
  link = null
) => {
  if (!tokens.length) return;

  const message = {
    tokens,
    notification: { title, body },
    data: stringifyData(data),
    webpush: {
      fcmOptions: {
        link:
          link ||
          process.env.DEFAULT_NOTIFICATION_LINK ||
          "https://officer-apps.vercel.app/",
      },
    },
  };

  const response = await admin.messaging().sendEachForMulticast(message);

  const failedTokens = [];
  response.responses.forEach((resp, index) => {
    if (!resp.success) {
      const errorCode = resp.error?.code;
      console.log(`Failed token ${tokens[index]}: ${errorCode}`);
      if (errorCode === 'messaging/registration-token-not-registered' ||
          errorCode === 'messaging/invalid-registration-token') {
        failedTokens.push(tokens[index]);
      }
    }
  });

  if (failedTokens.length > 0) {
    console.log(`Found ${failedTokens.length} invalid FCM tokens (not removing):`, failedTokens);
  }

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
  sendToUser,
  sendToMultipleUsers,
  sendToTokens
};
