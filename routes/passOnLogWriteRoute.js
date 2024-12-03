const Controller = require('../controllers/passOnLogWriteController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const parkingValidator = require('../validatorModels/parkingViolationValidator');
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

app.post('/add', checkUserAuth, auth.officer, upload.array("attachments", 20), Controller.passOnLogCreate);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.passLogGetById);
app.get('/getAll', checkUserAuth, auth.adminOrOfficer, Controller.getAllPassLog);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.passLogDelete);
app.get('/getByUserId/:userId', checkUserAuth, auth.officer, Controller.getAllPassLogByUserId);
app.put('/update/:_id', checkUserAuth, auth.adminOrOfficer, upload.array("attachments", 20), Controller.passOnLogUpdate);
app.delete('/remove-file/:reportId/:attachmentId', checkUserAuth, auth.admin, Controller.removeAttachment);
app.post('/filter', checkUserAuth, auth.admin, Controller.filterPassOnLogReports);
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile);

module.exports = (app);