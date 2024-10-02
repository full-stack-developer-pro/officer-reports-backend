const Controller = require('../controllers/officerTourStopController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tourStopValidator = require('../validatorModels/officerTourStopValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', checkUserAuth, auth.admin, validator.body(tourStopValidator.stopTourSchema), Controller.addTourStop); 
// app.put('/update/:id', Controller.updateObservation); 
// app.get('/get/:_id', Controller.observationGetById); 
// app.get('/getAll', Controller.getAllObservations); 
// app.delete('/delete/:_id', Controller.observationDelete);

module.exports = (app);