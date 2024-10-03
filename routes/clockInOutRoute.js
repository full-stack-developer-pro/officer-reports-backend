const Controller = require('../controllers/clockInOutController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/clientUserValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/shift-start', checkUserAuth, auth.officer, Controller.startShift); 
app.post('/shift-end', checkUserAuth, auth.officer, Controller.endShift); 
// app.put('/update/:id',  checkUserAuth, auth.admin, Controller.userUpdate); 
// app.get('/get/:_id', checkUserAuth, auth.admin, Controller.userGetById); 
// app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllUsers); 
// app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.userDelete); 
// app.put('/changePassword/:_id', checkUserAuth, auth.admin, validator.body(userValidator.changePasswordSchema), Controller.changePassword);
// app.get('/getByClientId/:clientId', checkUserAuth, auth.admin, Controller.getAllUsersByClientId); 

module.exports = (app);