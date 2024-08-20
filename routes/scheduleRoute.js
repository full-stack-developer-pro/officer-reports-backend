const Controller = require('../controllers/scheduleController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const scheduleValidator = require('../validatorModels/scheduleValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', validator.body(scheduleValidator.scheduleAddSchema), Controller.createSchedule); 

module.exports = (app);