const Controller = require('../controllers/clockInOutController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/clientUserValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/shift-start', checkUserAuth, auth.officer, Controller.startShift); 
app.post('/shift-end', checkUserAuth, auth.officer, Controller.endShift);  
app.get('/get/:clientSiteId', checkUserAuth, auth.officer, Controller.getClockInOut);
app.get('/getByUserId/:userId', checkUserAuth, auth.admin, Controller.getClockInOutByUserId);

module.exports = (app);