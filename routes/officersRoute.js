const Controller = require('../controllers/officersController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true })
const officerValidator = require('../validatorModels/officersValidator');
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/create', checkUserAuth, auth.admin, upload.fields([
    { name: 'drivingLicense' },
    { name: 'firearmPermit' },
    { name: 'securityGuardCard' }
]), Controller.officerCreate);
app.post('/login', validator.body(officerValidator.loginSchema), Controller.login);
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.officerGetById);
app.get("/getAll", checkUserAuth, auth.adminOrOfficer, Controller.getAllOfficers);
app.put("/change-password/:_id", Controller.changePassword);
app.put("/update/:_id", checkUserAuth, auth.adminOrOfficer, upload.fields([
    { name: 'drivingLicense' },
    { name: 'firearmPermit' },
    { name: 'securityGuardCard' }
]), Controller.officerUpdate);
app.get("/getSupervisor", checkUserAuth, auth.admin, Controller.getSuperviser);
app.get("/getCCR/:adminId", checkUserAuth, auth.admin, Controller.getCCRUsers);

module.exports = (app);