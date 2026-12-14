const Controller = require('../controllers/officerApplicationController')
const express = require('express');
const app = express();
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require("../services/multerService");


app.post("/add", checkUserAuth, upload.any(), Controller.addOfficerApplication);
app.get("/getAll", checkUserAuth, Controller.getAllOfficerApplications);
app.get("/get/:id", checkUserAuth, Controller.getOfficerApplication);
app.put("/update/:id", checkUserAuth, upload.any(), Controller.updateOfficerApplicationStatus);
app.delete("/delete/:id", checkUserAuth, Controller.deleteOfficerApplication);

module.exports = (app);