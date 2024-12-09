const Controller = require('../controllers/trainingSessionController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const trainingValidator = require('../validatorModels/trainingValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create',checkUserAuth, auth.admin, validator.body(trainingValidator.trainingSchema), Controller.trainingForm); 

module.exports = (app);