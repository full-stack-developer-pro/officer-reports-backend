const Controller = require('../controllers/siteAssignmentController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const siteValidator = require('../validatorModels/siteAssignmentValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', validator.body(siteValidator.siteAssignmentSchema), Controller.siteAssignmentCreate); 
app.put('/update/:id', Controller.updateSiteAssignment); 
app.get('/get/:_id', Controller.siteAssignmentGetById); 
app.get('/getAll', Controller.getAllSiteAssignment); 
app.delete('/delete/:_id', Controller.assignmentDelete); 

module.exports = (app);