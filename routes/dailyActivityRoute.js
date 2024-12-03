const Controller = require('../controllers/dailyActivityReportController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const dailyReportValidator = require('../validatorModels/dailyActivityReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const multer = require('multer');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads');
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const upload = multer({ storage: storage });


app.post('/add', checkUserAuth, auth.officer,  upload.array('attachments', 20),  validator.body(dailyReportValidator.addDailyActivityReportSchema), Controller.addDailyActivityReport);
app.put('/update/:_id',  upload.array('attachments', 20), Controller.updateDailyActivityReport);  
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.dailyActivityReportGetById);  
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllDailyActivityReports);  
app.delete('/delete/:_id',  checkUserAuth, auth.admin, Controller.dailyActivityReportDelete); 
app.delete('/remove/:reportId/:attachmentId',  checkUserAuth, auth.admin, Controller.removeAttachment); 
app.post('/send-mail/:reportId', checkUserAuth, auth.admin, Controller.sendReportEmail); 
app.post('/filter', checkUserAuth, auth.admin, Controller.filterDailyActivityReports); 
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile); 

module.exports = (app);