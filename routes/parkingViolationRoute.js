const Controller = require('../controllers/parkingViolationController')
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

app.post('/add', upload.array("attachments", 20),validator.body(parkingValidator.addParkingReportSchema), Controller.parkingViolationReportAdd);
app.put('/update/:id', upload.array("attachments", 20), Controller.parkingViolationReportUpdate);
app.get('/get/:_id', Controller.parkingViolationReportGetById);
app.get('/getAll', Controller.getAllParkingViolationReport);
app.delete('/delete/:_id', Controller.parkingViolationReportDelete);
app.post('/search', Controller.parkingViolationSearch);


module.exports = (app);