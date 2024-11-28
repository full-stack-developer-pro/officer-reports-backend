const Controller = require('../controllers/siteUserController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/clientUserValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/add', checkUserAuth, auth.admin, validator.body(userValidator.userAddSchema), Controller.siteUserCreate); 
app.put('/update/:id',  checkUserAuth, auth.admin, Controller.userUpdate); 
app.get('/get/:_id', checkUserAuth, auth.admin, Controller.userGetById); 
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllUsers); 
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.userDelete); 
app.put('/changePassword/:_id', checkUserAuth, auth.admin, validator.body(userValidator.changePasswordSchema), Controller.changePassword);
app.get('/getBySiteId/:assignSiteIds', checkUserAuth, auth.admin, Controller.getAllUsersBySiteId); 

module.exports = (app);