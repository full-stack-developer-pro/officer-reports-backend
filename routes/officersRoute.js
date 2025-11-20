const Controller = require('../controllers/officersController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true })
const officerValidator = require('../validatorModels/officersValidator');
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/create', upload.any(), checkUserAuth, auth.admin, Controller.officerCreate);
app.put("/update/:_id", checkUserAuth, auth.adminOrOfficer, upload.any(), Controller.officerUpdate);
app.post('/login', validator.body(officerValidator.loginSchema), Controller.login);
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.officerGetById);
app.get("/getAll", checkUserAuth, auth.adminOrOfficer, Controller.getAllOfficers);
app.put("/change-password/:_id", Controller.changePassword);
app.get("/getSupervisor", checkUserAuth, auth.admin, Controller.getSuperviser);
app.get("/getCCR/:adminId", checkUserAuth, auth.admin, Controller.getCCRUsers);
app.delete("/delete/:_id", checkUserAuth, auth.admin, Controller.officerDelete);
app.post("/fire", checkUserAuth, auth.admin, Controller.officerFire);
app.post("/forgot-password",  checkUserAuth, auth.admin, Controller.forgotPassword);
app.post("/verify-otp", checkUserAuth, auth.admin, Controller.verifyOTP);

module.exports = (app);