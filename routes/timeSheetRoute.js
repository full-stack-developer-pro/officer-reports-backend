const Controller = require('../controllers/timesheetController');
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true });
const timeSheetValidator = require('../validatorModels/timeSheetValidator');
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/create', checkUserAuth, validator.body(timeSheetValidator.timeSheetValidation), Controller.createTimeSheet);
app.get("/get/:id", checkUserAuth, Controller.getById);
app.get("/getByUser/:userId", checkUserAuth, Controller.getByUserId);
app.put("/update/:id", checkUserAuth, Controller.updateTimeSheet);
app.get("/getAll", checkUserAuth, Controller.getAll);
app.delete("/delete/:id", checkUserAuth, Controller.deleteTimeSheet);
app.put("/update-status", checkUserAuth, validator.body(timeSheetValidator.timeSheetStatusUpdate), Controller.updateTimeSheetStatus);
app.post("/upload-file", checkUserAuth, upload.single('file'), Controller.timeSheetFileUpload);
app.get("/files/:userId", checkUserAuth, Controller.getUserTimeSheetFiles);

module.exports = (app);