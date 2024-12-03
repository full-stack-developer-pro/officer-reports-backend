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

app.post('/add', checkUserAuth, auth.officer, upload.array("attachments", 20),validator.body(maintenanceValidator.addMaintenanceReportSchema), Controller.maintenanceReportAdd);
app.put('/update/:id', checkUserAuth, auth.admin, upload.array("attachments", 20), Controller.maintenanceReportUpdate);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.maintenanceReportGetById);
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllMaintenanceReport);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.maintenanceReportDelete );
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, auth.admin, Controller.removeAttachment );
app.post('/filter', checkUserAuth, auth.admin, Controller.filterMaintenanceReports );
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile );

module.exports = (app);