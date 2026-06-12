const EmailThread = require("../models/emailThreadModel");
const EmailMessage = require("../models/emailMessageModel");

function normalizeMessageId(value) {
  if (!value) return null;

  return value
    .replace(/^</, "")
    .replace(/>$/, "")
    .trim();
}

function extractHeader(
  rawHeaders,
  name
) {
  const regex = new RegExp(
    `^${name}:\\s*(.+)$`,
    "im"
  );

  return (
    rawHeaders
      ?.match(regex)?.[1]
      ?.trim() || ""
  );
}

exports.receive = async (req, res) => {
  try {
    console.log("================================");
    console.log("SENDGRID INBOUND WEBHOOK");
    console.log("================================");

    console.log("BODY:");
    console.dir(req.body, { depth: null });

    console.log("FILES:");
    console.dir(req.files, { depth: null });

    return res.status(200).json({
      success: true,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// exports.receive = async (
//   req,
//   res
// ) => {
//   try {
//     console.log(
//       "SENDGRID WEBHOOK"
//     );

//     const body = req.body;

//     const from =
//       body.from || "";

//     const to =
//       body.to || "";

//     const subject =
//       body.subject || "";

//     const html =
//       body.html || "";

//     const text =
//       body.text || "";

//     const rawHeaders =
//       body.headers || "";

//     const messageId =
//       normalizeMessageId(
//         extractHeader(
//           rawHeaders,
//           "Message-ID"
//         )
//       );

//     const inReplyTo =
//       normalizeMessageId(
//         extractHeader(
//           rawHeaders,
//           "In-Reply-To"
//         )
//       );

//     const references =
//       extractHeader(
//         rawHeaders,
//         "References"
//       )
//         ?.split(/\s+/)
//         ?.map(
//           normalizeMessageId
//         )
//         ?.filter(Boolean) || [];

//     const duplicate =
//       await EmailMessage.findOne({
//         messageId,
//       });

//     if (duplicate) {
//       return res.status(200).json({
//         success: true,
//         duplicate: true,
//       });
//     }

//     let thread = null;

//     if (inReplyTo) {
//       const parentMessage =
//         await EmailMessage.findOne(
//           {
//             messageId:
//               inReplyTo,
//           }
//         );

//       if (parentMessage) {
//         thread =
//           await EmailThread.findById(
//             parentMessage.thread
//           );
//       }
//     }

//     if (!thread) {
//       thread =
//         await EmailThread.create({
//           subject,

//           participants: [
//             from,
//             process.env
//               .SENDGRID_SENDER_EMAIL,
//           ],
//         });
//     }

//     const message =
//       await EmailMessage.create({
//         thread: thread._id,

//         from,

//         to:
//           typeof to === "string"
//             ? to
//                 .split(",")
//                 .map((e) =>
//                   e.trim()
//                 )
//             : [to],

//         subject,

//         text,

//         html,

//         direction:
//           "inbound",

//         messageId,

//         inReplyTo,

//         references,

//         raw: body,
//       });

//     thread.lastMessageAt =
//       new Date();

//     thread.lastMessageId =
//       messageId;

//     await thread.save();

//     console.log(
//       "Inbound saved:",
//       message._id
//     );

//     return res.status(200).json({
//       success: true,
//     });
//   } catch (error) {
//     console.log(
//       "Inbound error:",
//       error
//     );

//     return res.status(500).json({
//       success: false,
//       message:
//         error.message,
//     });
//   }
// };