const Controller = require('../controllers/parkingViolationController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const parkingValidator = require('../validatorModels/parkingViolationValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.officer, upload.array("attachments"),validator.body(parkingValidator.addParkingReportSchema), Controller.parkingViolationReportAdd);
app.put('/update/:id', upload.array("attachments"), Controller.parkingViolationReportUpdate);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.parkingViolationReportGetById);
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllParkingViolationReport);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.parkingViolationReportDelete);
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, auth.admin, Controller.removeAttachment);
app.post('/search', checkUserAuth, auth.adminOrOfficer, Controller.parkingViolationSearch);
app.post('/filter', checkUserAuth, auth.admin, Controller.filterParkingViolationReports);
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile);


module.exports = (app);