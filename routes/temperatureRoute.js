const Controller = require('../controllers/temperatureLogController');
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true});
const tempValidator = require('../validatorModels/temperatureValidator');
const {checkUserAuth} = require("../middleware/auth");
const auth = require("../services/roleService");
const multer = require('multer');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads');
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const upload = multer({ storage: storage });


app.post('/add', checkUserAuth, auth.officer, validator.body(tempValidator.temperatureSchema), Controller.temperatureLogCreate);  
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.temperatureLogGetById);
app.get("/getAll", checkUserAuth, auth.admin, Controller.getAllTemperatureLog);
app.delete("/delete/:_id", checkUserAuth, auth.admin, Controller.temperatureLogDelete);
app.put("/update/:id", checkUserAuth, auth.adminOrOfficer, upload.array("attachments", 20), Controller.updateAttachments);
app.delete("/remove-file/:reportId/:attachmentId", checkUserAuth, auth.admin, Controller.removeAttachment);
app.post("/filter", checkUserAuth, auth.admin, Controller.filterTemperatureReports);
app.post("/download", checkUserAuth, auth.admin, Controller.downloadFile);

module.exports = (app);