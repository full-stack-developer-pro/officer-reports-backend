const Controller = require('../controllers/siteUserController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/clientUserValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/add', checkUserAuth, auth.superadmin, Controller.siteUserCreate); 
app.put('/update/:id',  checkUserAuth, auth.superadmin, Controller.userUpdate); 
app.get('/get/:_id', checkUserAuth, auth.superadmin, Controller.userGetById); 
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllUsers); 
app.delete('/delete/:_id', checkUserAuth, auth.superadmin, Controller.userDelete); 
app.put('/changePassword/:_id', checkUserAuth, auth.superadmin, validator.body(userValidator.changePasswordSchema), Controller.changePassword);
app.get('/getBySiteId/:assignSiteIds', checkUserAuth, auth.superadmin, Controller.getAllUsersBySiteId); 

module.exports = (app);