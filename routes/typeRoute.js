const Controller = require('../controllers/typeController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const typeValidator = require('../validatorModels/typeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', validator.body(typeValidator.typeAddSchema), Controller.addType); 
app.put("/update/:id", Controller.updateType);
app.get("/get/:_id", Controller.typeGetById);
app.get("/getAll", Controller.getAllLists);
app.delete("/delete/:_id", Controller.typeDelete);
 
module.exports = (app);