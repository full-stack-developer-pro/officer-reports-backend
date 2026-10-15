const Controller = require("../controllers/automationEmailLogController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

app.get("/vacation-coverage", checkUserAuth, Controller.getVacationCoverageLogsByOfficer);
app.get('/get', checkUserAuth, auth.superadmin, Controller.getEmailLogs);
app.get('/get/:id', checkUserAuth, auth.superadmin, Controller.getEmailById);

module.exports = app;
