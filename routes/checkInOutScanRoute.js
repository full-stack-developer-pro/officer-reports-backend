const Controller = require('../controllers/checkInOutScanController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const categoryValidator = require('../validatorModels/categoryValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/checkIn', checkUserAuth, auth.officer, Controller.checkInScan); 
app.put('/checkOut', checkUserAuth, auth.officer, Controller.checkOutScan); 
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllCheckInOut); 
app.post('/checkInOut/filter', checkUserAuth, auth.admin, Controller.filterCheckInOut); 
app.post('/file-download', checkUserAuth, auth.admin, Controller.downloadFile); 

module.exports = (app);