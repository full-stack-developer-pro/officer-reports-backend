const Controller = require('../controllers/clientController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const clientValidator = require('../validatorModels/clientValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.superadmin, validator.body(clientValidator.clientAddSchema), Controller.clientAdd); 
app.put('/update/:_id', Controller.clientUpdate); 
app.get('/get/:_id', Controller.getById); 
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllClients); 
app.delete('/delete/:_id', checkUserAuth, auth.superadmin, Controller.clientDelete); 
 
module.exports = (app);