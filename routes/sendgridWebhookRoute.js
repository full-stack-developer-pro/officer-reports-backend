const express = require("express");
const router = express.Router();
const Controller = require("../controllers/sendgridWebhookController");
const multer = require("multer");

const upload = multer();

router.post(
  "/sendgrid/inbound",
  upload.any(),
  Controller.receive
);

module.exports = router;
