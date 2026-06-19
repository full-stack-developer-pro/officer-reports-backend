const Controller = require('../controllers/officerApplicationController')
const express = require('express');
const app = express();
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService")


app.post("/add", checkUserAuth, Controller.addOfficerApplication);
app.get("/getAll", checkUserAuth, Controller.getAllOfficerApplications);
app.get("/get/:id", checkUserAuth, Controller.getOfficerApplication);
app.put("/update/:id", checkUserAuth, Controller.updateOfficerApplicationStatus);
app.delete("/delete/:id", checkUserAuth, Controller.deleteOfficerApplication);

module.exports = (app);