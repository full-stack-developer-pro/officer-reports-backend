const UserToken = require("../models/fcmTokenModel");
const Notification = require("../models/notificationModel");

const createNotification = async (data) => {
  try {
    await Notification.create(data);
  } catch (err) {
    console.error("Notification Save Error:", err);
  }
};

module.exports = createNotification;


// class NotificationService {
//   /**
//    * Send a notification to a single user by userId
//    * @param {string} userId - MongoDB ObjectId of the user
//    * @param {string} title - Notification title
//    * @param {string} body - Notification body
//    * @param {object} data - Optional custom data payload
//    * @param {string} link - URL to open when notification is clicked
//    * @returns {Promise<object>} - Firebase response
//    */
//   static async sendToUser(userId, title, body, data = {}, link = null) {
//     const userToken = await UserToken.findOne({ userId });
//     if (!userToken || !userToken.fcmToken) {
//       throw new Error(`No FCM token found for user ${userId}`);
//     }

//     const message = {
//       token: userToken.fcmToken,
//       notification: { title, body },
//       data: data,
//       webpush: {
//         fcmOptions: {
//           link: link || process.env.DEFAULT_NOTIFICATION_LINK || 'https://officer-apps.vercel.app/',
//         },
//       },
//     };

//     const response = await admin.messaging().send(message);
//     return response;
//   }
// }

// module.exports = NotificationService;