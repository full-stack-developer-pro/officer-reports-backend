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
  console.log("Sending notification with message payload:", message);

  const response = await admin.messaging().sendEachForMulticast(message);
  console.log(`Notification sent: ${response.successCount} successful, ${response.failureCount} failed.`);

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

// const sendToTokens = async (
//   tokens = [],
//   title,
//   body,
//   data = {},
//   link = null
// ) => {
//   try {
//     if (!tokens.length) return;
//     const uniqueTokens = [...new Set(tokens)].filter(Boolean);

//     if (!uniqueTokens.length) return;

//     const message = {
//       tokens: uniqueTokens,
//       data: {
//         title: String(title || ""),
//         body: String(body || ""),
//         ...stringifyData(data),
//       },
//       webpush: {
//         fcmOptions: {
//           link:
//             link ||
//             process.env.DEFAULT_NOTIFICATION_LINK ||
//             "https://officer-apps.vercel.app/",
//         },
//       },
//     };

//     const response = await admin.messaging().sendEachForMulticast(message);

//     const failedTokens = [];

//     response.responses.forEach((resp, index) => {
//       if (!resp.success) {
//         const errorCode = resp.error?.code;
//         const failedToken = uniqueTokens[index];

//         if (
//           errorCode === "messaging/registration-token-not-registered" ||
//           errorCode === "messaging/invalid-registration-token"
//         ) {
//           failedTokens.push(failedToken);
//         }
//       }
//     });

//     if (failedTokens.length > 0) {

//       await UserToken.deleteMany({
//         fcmToken: { $in: failedTokens },
//       });
//     }

//     return response;
//   } catch (error) {
//     console.error("Error sending notifications:", error);
//     throw error;
//   }
// };

// const stringifyData = (data) => {
//   const result = {};
//   for (const key in data) {
//     result[key] = String(data[key]);
//   }
//   return result;
// };

module.exports = {
  createNotification,
  sendToUser,
  sendToMultipleUsers,
  sendToTokens
};
