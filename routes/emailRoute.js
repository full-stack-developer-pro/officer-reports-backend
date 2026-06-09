const express = require("express");
const router = express.Router();
const upload = require("../services/multerService");
const emailThreadsController = require("../controllers/emailThreadsController");
const { checkUserAuth } = require("../middleware/auth");

router.post("/send", checkUserAuth, upload.array("attachments"), emailThreadsController.sendEmail);
router.get("/get/:contextId", checkUserAuth, emailThreadsController.getThreadByContextId);

module.exports = router;
