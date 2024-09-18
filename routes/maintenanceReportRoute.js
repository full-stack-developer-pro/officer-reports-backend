const Controller = require('../controllers/maintenanceReportController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const maintenanceValidator = require('../validatorModels/maintenanceReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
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

app.post('/add', upload.array("attachments", 20),validator.body(maintenanceValidator.addMaintenanceReportSchema), Controller.maintenanceReportAdd);
app.put('/update/:id', upload.array("attachments", 20), Controller.maintenanceReportUpdate);
app.get('/get/:_id', Controller.maintenanceReportGetById);
app.get('/getAll', Controller.getAllMaintenanceReport);
app.delete('/delete/:_id', Controller.maintenanceReportDelete );


module.exports = (app);