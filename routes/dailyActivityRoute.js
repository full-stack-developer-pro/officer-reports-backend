const Controller = require('../controllers/dailyActivityReportController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const dailyReportValidator = require('../validatorModels/dailyActivityReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.officer,  upload.array('attachments'), Controller.addDailyActivityReport);
app.put('/update/:_id',  upload.array('attachments'), Controller.updateDailyActivityReport);  
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.dailyActivityReportGetById);  
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllDailyActivityReports);  
app.delete('/delete/:_id',  checkUserAuth, auth.superadmin, Controller.dailyActivityReportDelete); 
app.delete('/remove/:reportId/:attachmentId',  checkUserAuth, auth.superadmin, Controller.removeAttachment); 
app.post('/send-mail/:reportId', checkUserAuth, auth.superadmin, Controller.sendReportEmail); 
app.post('/filter', checkUserAuth, auth.superadmin, Controller.filterDailyActivityReports);  

module.exports = (app);