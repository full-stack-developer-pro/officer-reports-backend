const Controller = require('../controllers/scheduleController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const scheduleValidator = require('../validatorModels/scheduleValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', checkUserAuth, auth.superadmin, Controller.createSchedule); 
app.get("/get/:_id", checkUserAuth, auth.officer, Controller.scheduleGetById);
app.get("/getAll", checkUserAuth, auth.officer, Controller.getAllSchedule);
app.get("/getByUserId/:userId", checkUserAuth,  Controller.getAllScheduleByUserId);
app.delete("/delete/:_id", checkUserAuth, auth.superadmin, Controller.scheduleDelete);
app.get("/filter", checkUserAuth, auth.superadmin, Controller.filter);
app.put("/edit/:scheduleId", checkUserAuth, auth.superadmin, Controller.editSchedule);
app.put("/update/:scheduleId", checkUserAuth, auth.superadmin, Controller.updateSchedule);
app.post("/filter-dates", checkUserAuth, Controller.filterSchedules);
app.get("/call-off", checkUserAuth, Controller.getCallOffSchedules);
app.get("/getByVacationId/:vacationId", checkUserAuth, Controller.getSchedulesByVacationId);

module.exports = (app);