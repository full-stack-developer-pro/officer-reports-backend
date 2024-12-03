const Controller = require('../controllers/truckCheckInController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const truckCheckInValidator = require('../validatorModels/truckCheckInValidator');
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

app.post('/add', checkUserAuth, auth.officer, upload.array("attachments", 20),validator.body(truckCheckInValidator.truckCheckInSchema), Controller.truckCheckInCreate);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.truckCheckInGetById);
app.get('/getAll', checkUserAuth, auth.adminOrOfficer, Controller.getAllTruckCheckIn);
app.get('/getByUserId/:userId', checkUserAuth, auth.officer, Controller.getAllTruckLogsByUserId);
app.put('/update/:_id', checkUserAuth, auth.admin,  upload.array("attachments", 20), Controller.updateTruckCheckInAttachments);
app.post('/filter', checkUserAuth, auth.admin, Controller.filterTruckLogReports);
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile);

// checked out
app.put('/checkOut/:id', checkUserAuth, auth.officer, Controller.truckCheckOut);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.truckCheckInAndOutDelete);
app.delete('/remove-file/:reportId/:attachmentId', checkUserAuth, auth.admin, Controller.removeAttachment);

module.exports = (app);