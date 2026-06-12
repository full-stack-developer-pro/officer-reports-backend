const express = require("express");
const router = express.Router();
const Controller = require("../controllers/sendgridWebhookController");

router.post("/inbound", express.json({ limit: '5mb' }), Controller.receive);

module.exports = router;
