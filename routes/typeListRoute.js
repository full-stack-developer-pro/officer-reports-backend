const Controller = require('../controllers/typeListController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const listTypeValidator = require('../validatorModels/typeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create',checkUserAuth, auth.superadmin, validator.body(listTypeValidator.listTypeSchema), Controller.createListType); 
app.put('/update/:id',checkUserAuth, auth.superadmin, Controller.updateTypeList); 
app.get('/get/:_id', Controller.typeListGetById); 
app.get('/getAll',checkUserAuth, auth.superadmin, Controller.getAllTypeLists); 
app.delete('/delete/:_id',checkUserAuth, auth.superadmin, Controller.typeListDelete); 

module.exports = (app);