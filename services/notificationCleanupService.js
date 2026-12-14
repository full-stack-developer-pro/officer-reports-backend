const Notification = require("../models/notificationModel");

module.exports.deleteNotificationsByContext = async (contextId, contextModel) => {
    const result = await Notification.deleteMany({ contextId, contextModel });

    return { deletedNotifications: result.deletedCount };
};
