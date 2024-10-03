const Controller = require('../controllers/policyManualController')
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

app.post('/add', checkUserAuth, auth.admin, upload.array("attachments", 20), Controller.policyManualAdd);
app.get('/get/:_id', checkUserAuth, auth.adminOrOfficer, Controller.policyGetById);
app.get('/getAll', checkUserAuth, auth.adminOrOfficer, Controller.getAllPolicyManual);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.policyDelete);
app.put('/update/:_id', checkUserAuth, auth.admin,  upload.array("attachments", 20), Controller.policyManualUpdate);

module.exports = (app);