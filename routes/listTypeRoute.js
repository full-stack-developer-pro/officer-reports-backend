const Controller = require('../controllers/listTypeController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const listTypeValidator = require('../validatorModels/listTypeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', validator.body(listTypeValidator.listTypeSchema), Controller.createListType); 

 
module.exports = (app);