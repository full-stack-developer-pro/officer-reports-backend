const Controller = require("../controllers/employeeSeparationController");
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");

app.post('/create', checkUserAuth, auth.officer, Controller.createSeparationReport);
app.get('/get/:id', checkUserAuth, auth.officer, Controller.getSeparationReportById);
app.get('/get-all', checkUserAuth, auth.officer, Controller.getAllSeparationReports);
app.put('/update/:id', checkUserAuth, auth.officer, Controller.updateSeparationReport);
app.delete('/delete/:id', checkUserAuth, auth.officer, Controller.deleteSeparationReport);
app.get('/get-by-user/:userId', checkUserAuth, auth.officer, Controller.getByUserId);

module.exports = (app);
