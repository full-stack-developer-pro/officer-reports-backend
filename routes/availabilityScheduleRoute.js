const Controller = require('../controllers/availabilityController');
const express = require('express');
const app = express();
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");


app.post('/add', checkUserAuth, Controller.createAvailabilitySchedule);
app.get('/getAll', checkUserAuth, Controller.getAllAvailabilitySchedules);
app.get('/get/:id', checkUserAuth, Controller.getAvailability);
app.put('/update/:id', checkUserAuth, Controller.updateAvailabilitySchedule);
app.delete('/delete/:id', checkUserAuth, Controller.deleteAvailabilitySchedule);
app.get('/getByOfficeId/:officeId', checkUserAuth, Controller.getAvailabilityByOfficeId);
app.get('/current-week', checkUserAuth, Controller.getOfficerCurrentWeekAvailability);

module.exports = (app);