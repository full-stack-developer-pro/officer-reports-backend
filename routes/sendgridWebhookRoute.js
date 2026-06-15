const express = require("express");
const router = express.Router();
const Controller = require("../controllers/sendgridWebhookController");
const upload = require("../services/multerService");

router.post("/inbound", upload.any(), Controller.receive);

module.exports = router;
