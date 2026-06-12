const express = require("express");
const router = express.Router();
const Controller = require("../controllers/sendgridWebhookController");
const multer = require("multer");

const upload = multer();

router.post(
  "/inbound",
  upload.any(),
  Controller.receive
);

module.exports = router;
