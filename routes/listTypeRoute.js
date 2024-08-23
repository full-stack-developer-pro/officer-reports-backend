const Controller = require('../controllers/listTypeController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const listTypeValidator = require('../validatorModels/listTypeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', validator.body(listTypeValidator.listTypeSchema), Controller.createListType); 
app.put("/update/:id", Controller.updateListType);
app.get("/get/:_id", Controller.listTypeGetById);
app.get("/getAll", Controller.getAllListTypes);
app.delete("/delete/:_id", Controller.listTypeDelete);
 
module.exports = (app);