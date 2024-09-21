const Controller = require('../controllers/temperatureLogController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tempValidator = require('../validatorModels/temperatureValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.officer, validator.body(tempValidator.temperatureSchema), Controller.temperatureLogCreate);  
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.temperatureLogGetById);
app.get("/getAll", checkUserAuth, auth.admin, Controller.getAllTemperatureLog);
app.delete("/delete/:_id", checkUserAuth, auth.admin, Controller.temperatureLogDelete);

module.exports = (app);