const Controller = require('../controllers/policyManualController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const parkingValidator = require('../validatorModels/parkingViolationValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.admin, upload.array("attachments"), Controller.policyManualAdd);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.policyGetById);
app.get('/getAll', checkUserAuth, auth.adminOrOfficer, Controller.getAllPolicyManual);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.policyDelete);
app.put('/update/:_id', checkUserAuth, auth.admin,  upload.array("attachments"), Controller.policyManualUpdate);

module.exports = (app);