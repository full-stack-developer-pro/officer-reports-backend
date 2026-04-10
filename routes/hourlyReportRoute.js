const Controller = require("../controllers/hourlyReportController");
const express = require('express');
const router = express.Router();
const { checkUserAuth } = require("../middleware/auth");
const upload = require("../services/multerService");

router.post("/create", checkUserAuth, upload.array("attachments"), Controller.createHourlyReport);
router.get("/get/:siteId/:officerId", checkUserAuth, Controller.getHourlyReports);

module.exports = router;