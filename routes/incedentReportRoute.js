const Controller = require('../controllers/incidentReportController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const dailyReportValidator = require('../validatorModels/dailyActivityReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.adminOrOfficer, upload.array("attachments"), Controller.incidentReportAdd);
app.put('/update/:id', upload.array("attachments"), Controller.incedentReportUpdate);
app.get('/get/:_id', checkUserAuth, Controller.incedentReportGetById );
app.get('/getAll', checkUserAuth, Controller.getAllIncedentReport );
app.delete('/delete/:_id', checkUserAuth, Controller.incedentReportDelete );
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, Controller.removeAttachment );
app.post('/filter', checkUserAuth, Controller.filterIncidentReports );
app.post('/analysis', checkUserAuth, Controller.filterIncidentAnalysis );

module.exports = (app);