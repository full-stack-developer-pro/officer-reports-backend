const Controller = require('../controllers/vacationController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const typeValidator = require('../validatorModels/typeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.officer, Controller.vacationRequestCreate); 
app.get("/get/:_id", checkUserAuth, auth.officer, Controller.vacationGetById);
app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getAllVacations);
app.get("/getByUserId/:userId", checkUserAuth, auth.officer, Controller.getAllVacationsByUserId);
app.put("/update/:_id", checkUserAuth, auth.superadmin, Controller.updateStatus);
app.delete("/delete/:_id", checkUserAuth, Controller.deleteVacation);

module.exports = (app);