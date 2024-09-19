const Controller = require('../controllers/typeAssignmentController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const typeAssignmentValidator = require('../validatorModels/typeAssignmentValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', Controller.typeAssignmentCreateOrUpdate); 
app.get('/get/:typeListId', Controller.typeAssignmentGetById); 
app.get('/getAll', Controller.getAllAssignment); 
app.delete('/delete/:_id', Controller.assignmentDelete); 

module.exports = (app);