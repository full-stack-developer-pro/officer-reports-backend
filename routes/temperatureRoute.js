const Controller = require('../controllers/temperatureLogController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tempValidator = require('../validatorModels/temperatureValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', validator.body(tempValidator.temperatureSchema), Controller.temperatureLogCreate);  
app.get("/get/:_id", Controller.temperatureLogGetById);
app.get("/getAll", Controller.getAllTemperatureLog);
app.delete("/delete/:_id", Controller.temperatureLogDelete);

module.exports = (app);