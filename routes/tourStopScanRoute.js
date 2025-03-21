const Controller = require('../controllers/tourStopCheckInOutController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tourStopValidator = require('../validatorModels/tourStopScanValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/check-in', checkUserAuth, auth.officer, validator.body(tourStopValidator.checkInScanSchema), Controller.checkInScan); 
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllTourCheckIn);
app.get('/get/:id', checkUserAuth, auth.admin, Controller.getTourCheckIn);
app.post('/filter', checkUserAuth, auth.admin, Controller.filterTourCheckIn);
app.get('/get', checkUserAuth, auth.officer, Controller.getAllUserTourCheckIn);

module.exports = (app); 