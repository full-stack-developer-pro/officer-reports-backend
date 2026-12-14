const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");

module.exports.deleteEmailThreadsByContext = async (contextId, contextTypes) => {
  const contextFilter = {
    contextId,
    $or: [
      { contextModel: { $in: contextTypes } },
      { notificationLinkType: { $in: contextTypes } },
    ],
  };

  const [threadIds, messageThreadIds] = await Promise.all([
    EmailThread.distinct("_id", contextFilter),
    EmailMessage.distinct("thread", contextFilter),
  ]);
  const relatedThreadIds = [
    ...new Set([...threadIds, ...messageThreadIds].map(String)),
  ];

  const [deletedMessages, deletedThreads] = await Promise.all([
    EmailMessage.deleteMany({
      $or: [
        contextFilter,
        { thread: { $in: relatedThreadIds } },
      ],
    }),
    EmailThread.deleteMany({
      $or: [
        contextFilter,
        { _id: { $in: relatedThreadIds } },
      ],
    }),
  ]);

  return {
    deletedEmailThreads: deletedThreads.deletedCount,
    deletedEmailMessages: deletedMessages.deletedCount,
  };
};
