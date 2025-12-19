const Controller = require('../controllers/tourStopCheckInOutController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tourStopValidator = require('../validatorModels/tourStopScanValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/check-in', checkUserAuth, auth.officer, Controller.checkInScan); 
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllTourCheckIn);
app.get('/get/:id', checkUserAuth, auth.officer, Controller.getTourCheckIn);
app.post('/filter', checkUserAuth, auth.superadmin, Controller.filterTourCheckIn);
app.get('/getByUser/:siteId', checkUserAuth, auth.officer, Controller.getAllUserTourCheckIn);

module.exports = (app); 