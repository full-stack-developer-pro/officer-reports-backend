const Controller = require('../controllers/clockInOutController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const clockValidator = require('../validatorModels/clockInOutValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/shift-start', checkUserAuth, auth.officer, Controller.startShift);
app.post('/shift-end', checkUserAuth, auth.officer,  validator.body(clockValidator.clockOutSchema), Controller.endShift); 
app.get('/session/:userId/:siteId', checkUserAuth, auth.officer, Controller.getActiveSession); 
app.get('/get/:clientSiteId', checkUserAuth, auth.officer, Controller.getClockInOut);
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAll);
app.get('/get-user-attendance/:siteId', checkUserAuth, auth.officer, Controller.getAllForUser);
app.post('/filter', checkUserAuth, auth.superadmin, Controller.filterClockInOut);
app.post('/add', checkUserAuth, auth.superadmin, validator.body(clockValidator.clockAddSchema), Controller.clockAdd);
app.put('/update/:_id', checkUserAuth, auth.superadmin, Controller.updateClock);
app.delete('/delete/:clockId', checkUserAuth, auth.superadmin, Controller.clockRecordDelete);
app.post('/officers-filter', checkUserAuth, auth.superadmin, validator.body(clockValidator.officersAttendanceFilter), Controller.officersAttendenceFilter);
app.get('/get-data/:userId', checkUserAuth, auth.superadmin, Controller.getUserAttendance);
app.post('/check-location', checkUserAuth, Controller.checkOfficerLocation);
app.get('/get-location-alerts', checkUserAuth, auth.superadmin, Controller.getOfficerLocationAlerts);
app.get('/officers-on-site', checkUserAuth, Controller.getOfficersOnSite);

module.exports = (app);