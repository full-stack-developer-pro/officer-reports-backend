const Controller = require('../controllers/clockInOutController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const clockValidator = require('../validatorModels/clockInOutValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/shift-start', checkUserAuth, auth.officer,  validator.body(clockValidator.clockInSchema), Controller.startShift);
app.post('/shift-end', checkUserAuth, auth.officer,  validator.body(clockValidator.clockOutSchema), Controller.endShift);  
app.get('/get/:clientSiteId', checkUserAuth, auth.officer, Controller.getClockInOut);
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAll);
app.post('/filter', checkUserAuth, auth.admin, Controller.filterClockInOut);
app.post('/download-file', checkUserAuth, auth.admin, Controller.downloadFile);
app.post('/add', checkUserAuth, auth.admin, validator.body(clockValidator.clockAddSchema), Controller.clockAdd);
app.put('/update/:_id', checkUserAuth, auth.admin, Controller.updateClock);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.clockRecordDelete);
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFileForEditClock);

module.exports = (app);