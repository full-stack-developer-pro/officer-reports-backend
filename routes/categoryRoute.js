const Controller = require('../controllers/categoryController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const categoryValidator = require('../validatorModels/categoryValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.admin, validator.body(categoryValidator.categoryValidationSchema), Controller.addCategory); 
app.put('/update/:_id', checkUserAuth, auth.admin, Controller.updateCategory); 
app.get('/get/:_id', checkUserAuth, auth.admin, Controller.categoryGetById); 
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllCategories); 
app.get('/getSubcategories/:parentId', checkUserAuth, auth.admin, Controller.getAllByParentId); 
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.categoryDelete); 
 
module.exports = (app);