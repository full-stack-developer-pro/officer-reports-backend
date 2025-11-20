const Controller = require('../controllers/scheduleController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const scheduleValidator = require('../validatorModels/scheduleValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', checkUserAuth, auth.admin, Controller.createSchedule); 
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.scheduleGetById);
app.get("/getAll", checkUserAuth, auth.adminOrOfficer, Controller.getAllSchedule);
app.get("/getByUserId/:userId", checkUserAuth,  Controller.getAllScheduleByUserId);
app.delete("/delete/:_id", checkUserAuth, auth.admin, Controller.scheduleDelete);
app.get("/filter", checkUserAuth, auth.admin, Controller.filter);
app.put("/update/:scheduleId", checkUserAuth, auth.admin, Controller.updateSchedule);
app.post("/filter-dates", checkUserAuth, Controller.filterSchedules);
app.get("/call-off", checkUserAuth, Controller.getCallOffSchedules);

module.exports = (app);