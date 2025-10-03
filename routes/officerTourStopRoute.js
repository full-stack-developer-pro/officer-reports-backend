const Controller = require('../controllers/officerTourStopController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tourStopValidator = require('../validatorModels/officerTourStopValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', checkUserAuth, auth.admin, validator.body(tourStopValidator.stopTourSchema), Controller.addTourStop); 
app.put('/update/:id', checkUserAuth, auth.admin, Controller.updateTourStop); 
app.get('/get/:_id',  checkUserAuth, auth.adminOrOfficer, Controller.tourStopGetById); 
app.get('/getAll/:clientSiteId',  checkUserAuth, auth.admin, Controller.getAllTourStops); 
app.delete('/delete/:_id',  checkUserAuth, auth.admin, Controller.tourStopDelete);
app.post('/download-pdf/:clientSiteId', checkUserAuth, auth.admin, Controller.getAllForDownload);

module.exports = (app);