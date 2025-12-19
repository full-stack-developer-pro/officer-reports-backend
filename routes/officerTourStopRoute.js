const Controller = require('../controllers/officerTourStopController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const tourStopValidator = require('../validatorModels/officerTourStopValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', checkUserAuth, auth.superadmin, validator.body(tourStopValidator.stopTourSchema), Controller.addTourStop); 
app.put('/update/:id', checkUserAuth, auth.superadmin, Controller.updateTourStop); 
app.get('/get/:_id',  checkUserAuth, auth.officer, Controller.tourStopGetById); 
app.get('/getAll/:clientSiteId',  checkUserAuth, auth.superadmin, Controller.getAllTourStops); 
app.delete('/delete/:_id',  checkUserAuth, auth.superadmin, Controller.tourStopDelete);
app.post('/download-pdf/:clientSiteId', checkUserAuth, auth.superadmin, Controller.getAllForDownload);

module.exports = (app);