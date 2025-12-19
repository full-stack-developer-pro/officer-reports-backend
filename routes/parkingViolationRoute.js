const Controller = require('../controllers/parkingViolationController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const parkingValidator = require('../validatorModels/parkingViolationValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.officer, upload.array("attachments"), Controller.parkingViolationReportAdd);
app.put('/update/:id', upload.array("attachments"), Controller.parkingViolationReportUpdate);
app.get('/get/:_id', checkUserAuth, auth.officer, Controller.parkingViolationReportGetById);
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllParkingViolationReport);
app.delete('/delete/:_id', checkUserAuth, auth.superadmin, Controller.parkingViolationReportDelete);
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, auth.superadmin, Controller.removeAttachment);
app.post('/search', checkUserAuth, auth.officer, Controller.parkingViolationSearch);
app.post('/filter', checkUserAuth, auth.superadmin, Controller.filterParkingViolationReports);

module.exports = (app);