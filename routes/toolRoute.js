const Controller = require('../controllers/toolController');
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true});
const toolValidator = require('../validatorModels/toolValidator');
const {checkUserAuth} = require("../middleware/auth");
const auth = require("../services/roleService");

app.post('/add', checkUserAuth, auth.admin, validator.body(toolValidator.addToolSchema), Controller.addTool);  
app.get("/get/:id", checkUserAuth, auth.admin, Controller.getTool);
app.put("/update/:id", checkUserAuth, auth.admin, validator.body(toolValidator.updateToolSchema), Controller.updateTool);
app.get("/getAll", checkUserAuth, auth.admin, Controller.getTools);
app.delete("/delete/:id", checkUserAuth, auth.admin, Controller.deleteTool);
app.put("/duration-update/:id", checkUserAuth, auth.admin, Controller.addDuration);

module.exports = (app);