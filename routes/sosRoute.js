const Controller = require('../controllers/sosController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const sosValidatorSchema = require('../validatorModels/sosValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/send', checkUserAuth, auth.officer, validator.body(sosValidatorSchema.sosvalidator), Controller.sosSend); 
app.get('/get/:_id', checkUserAuth, auth.admin, Controller.sosGetById); 
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllSOS); 
app.put('/update/:_id', checkUserAuth, auth.admin, Controller.update); 
app.post('/filter', checkUserAuth, auth.admin, Controller.filterSOSLog); 
app.post('/file-download', checkUserAuth, auth.admin, Controller.downloadFile); 

module.exports = (app);