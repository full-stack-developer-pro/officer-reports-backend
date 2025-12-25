const Controller = require('../controllers/officersController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true })
const officerValidator = require('../validatorModels/officersValidator');
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/create', upload.any(), checkUserAuth, auth.superadmin, Controller.officerCreate);
app.put("/update/:_id", checkUserAuth, auth.officer, upload.any(), Controller.officerUpdate);
app.post('/login', validator.body(officerValidator.loginSchema), Controller.login);
app.get("/get/:_id", checkUserAuth, auth.officer, Controller.officerGetById);
app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getAllOfficers);
app.put("/change-password/:_id", Controller.changePassword);
app.get("/getSupervisor", checkUserAuth, auth.superadmin, Controller.getSuperviser);
app.get("/getCCR/:adminId", checkUserAuth, auth.superadmin, Controller.getCCRUsers);
app.delete("/delete/:_id", checkUserAuth, auth.superadmin, Controller.officerDelete);
app.post("/fire", checkUserAuth, auth.superadmin, Controller.officerFire);
app.post("/forgot-password",  checkUserAuth, auth.superadmin, Controller.forgotPassword);
app.post("/verify-otp", checkUserAuth, auth.superadmin, Controller.verifyOTP);
app.delete("/organization/:id", checkUserAuth, Controller.organizationDelete);

module.exports = (app);