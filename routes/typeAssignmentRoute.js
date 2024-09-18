const Controller = require('../controllers/typeAssignmentController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const typeAssignmentValidator = require('../validatorModels/typeAssignmentValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create',checkUserAuth, auth.admin, validator.body(typeAssignmentValidator.typeAssignmentSchema), Controller.typeAssignmentCreate); 
// app.put('/update/:id',checkUserAuth, auth.admin, Controller.updateTypeList); 
// app.get('/get/:_id', Controller.typeListGetById); 
// app.get('/getAll',checkUserAuth, auth.admin, Controller.getAllTypeLists); 
// app.delete('/delete/:_id',checkUserAuth, auth.admin, Controller.typeListDelete); 

module.exports = (app);