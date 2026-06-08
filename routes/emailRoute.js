const express = require("express");
const router = express.Router();
const emailThreadsController = require("../controllers/emailThreadsController");

router.post("/send", emailThreadsController.sendEmail);
router.get("/threads", emailThreadsController.getThreads);
router.get("/threads/:id", emailThreadsController.getThreadById);

module.exports = router;
