const express = require("express");
const router = express.Router();
const upload = require("../services/multerService");
const emailThreadsController = require("../controllers/emailThreadsController");
const { checkUserAuth } = require("../middleware/auth");

router.get("/bombbomb/videos", checkUserAuth, emailThreadsController.getBombBombVideos);
router.get("/bombbomb/templates", checkUserAuth, emailThreadsController.getBombBombTemplates);
router.get("/bombbomb/templates/:id", checkUserAuth, emailThreadsController.getBombBombTemplateById);
router.post("/send", checkUserAuth, upload.array("attachments"), emailThreadsController.sendEmail);
router.get("/get/:contextId", checkUserAuth, emailThreadsController.getThreadByContextId);
router.get("/getById/:id", checkUserAuth, emailThreadsController.getById);
router.get("/getAllIndividualThreads", checkUserAuth, emailThreadsController.getAllIndividualThreads);
router.get("/getByThreadId/:threadId", checkUserAuth, emailThreadsController.getByThreadId);
router.delete("/delete/:threadId", checkUserAuth, emailThreadsController.deleteMessage);
router.get("/getJobAndQuoteThreads", checkUserAuth, emailThreadsController.getJobAndQuoteThreads);

module.exports = router;
