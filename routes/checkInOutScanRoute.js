const Controller = require('../controllers/checkInOutScanController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const checkInOutValidator = require('../validatorModels/checkInOutScanValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/checkIn', checkUserAuth, auth.officer, validator.body(checkInOutValidator.checkInScanSchema), Controller.checkInScan); 
app.put('/checkOut', checkUserAuth, auth.officer, validator.body(checkInOutValidator.checkOutScanSchema), Controller.checkOutScan); 
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllCheckInOut); 
app.post('/checkInOut/filter', checkUserAuth, auth.superadmin, Controller.filterCheckInOut);  

module.exports = (app); 