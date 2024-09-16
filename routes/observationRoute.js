const Controller = require('../controllers/observationController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const observationValidator = require('../validatorModels/observationValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', validator.body(observationValidator.addObservationSchema), Controller.addObservation); 
app.put('/update/:id', Controller.updateObservation); 
app.get('/get/:_id', Controller.observationGetById); 
app.get('/getAll', Controller.getAllObservations); 
app.delete('/delete/:_id', Controller.observationDelete);

module.exports = (app);