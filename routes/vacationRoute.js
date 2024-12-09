const Controller = require('../controllers/vacationController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const typeValidator = require('../validatorModels/typeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.officer, Controller.vacationRequestCreate); 
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.vacationGetById);
app.get("/getAll", checkUserAuth, auth.admin, Controller.getAllVacations);
app.get("/getByUserId/:userId", checkUserAuth, auth.officer, Controller.getAllVacationsByUserId);
app.put("/update/:_id", checkUserAuth, auth.admin, Controller.updateStatus);
app.post("/file-download", checkUserAuth, auth.admin, Controller.downloadFile);

module.exports = (app);