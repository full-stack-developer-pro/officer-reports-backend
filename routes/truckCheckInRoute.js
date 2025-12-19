const Controller = require('../controllers/truckCheckInController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const truckCheckInValidator = require('../validatorModels/truckCheckInValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.officer, upload.array("attachments"), Controller.truckCheckInCreate);
app.get('/get/:_id', checkUserAuth, auth.officer, Controller.truckCheckInGetById);
app.get('/getAll', checkUserAuth, auth.officer, Controller.getAllTruckCheckIn);
app.get('/getByUserId/:userId', checkUserAuth, auth.officer, Controller.getAllTruckLogsByUserId);
app.put('/update/:_id', checkUserAuth, auth.superadmin,  upload.array("attachments"), Controller.updateTruckCheckInAttachments);
app.post('/filter', checkUserAuth, auth.superadmin, Controller.filterTruckLogReports);
// checked out
app.put('/checkOut/:id', checkUserAuth, auth.officer, Controller.truckCheckOut);
app.delete('/delete/:_id', checkUserAuth, auth.superadmin, Controller.truckCheckInAndOutDelete);
app.delete('/remove-file/:reportId/:attachmentId', checkUserAuth, auth.superadmin, Controller.removeAttachment);

module.exports = (app);