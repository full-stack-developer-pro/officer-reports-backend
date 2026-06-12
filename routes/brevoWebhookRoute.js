const express = require("express");
const router = express.Router();
const brevoWebhookController = require("../controllers/brevoWebhookController");

router.post("/inbound", express.json({ limit: '5mb' }), brevoWebhookController.receive);

module.exports = router;
