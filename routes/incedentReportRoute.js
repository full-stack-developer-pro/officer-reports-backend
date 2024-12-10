const Controller = require('../controllers/incidentReportController')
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

app.post('/add', checkUserAuth, auth.adminOrOfficer, upload.array("attachments", 20), Controller.incidentReportAdd);
app.put('/update/:id', upload.array("attachments", 20), Controller.incedentReportUpdate);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.incedentReportGetById );
app.get('/getAll', checkUserAuth, auth.adminOrOfficer, Controller.getAllIncedentReport );
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.incedentReportDelete );
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, auth.admin, Controller.removeAttachment );
app.post('/filter', checkUserAuth, auth.admin, Controller.filterIncidentReports );
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile );
app.post('/analysis', checkUserAuth, auth.admin, Controller.filterIncidentAnalysis );

module.exports = (app);