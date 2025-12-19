const Controller = require('../controllers/temperatureLogController');
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true});
const tempValidator = require('../validatorModels/temperatureValidator');
const {checkUserAuth} = require("../middleware/auth");
const auth = require("../services/roleService");
const upload = require('../services/multerService');


app.post('/add', checkUserAuth, auth.officer, Controller.temperatureLogCreate);  
app.get("/get/:_id", checkUserAuth, auth.officer, Controller.temperatureLogGetById);
app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getAllTemperatureLog);
app.delete("/delete/:_id", checkUserAuth, auth.superadmin, Controller.temperatureLogDelete);
app.put("/update/:id", checkUserAuth, auth.officer, upload.array("attachments"), Controller.updateAttachments);
app.delete("/remove-file/:reportId/:attachmentId", checkUserAuth, auth.superadmin, Controller.removeAttachment);
app.post("/filter", checkUserAuth, auth.superadmin, Controller.filterTemperatureReports);

module.exports = (app);