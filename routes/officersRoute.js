const Controller = require('../controllers/officersController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true })
const officerValidator = require('../validatorModels/officersValidator');
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/create', upload.any(), checkUserAuth, Controller.officerCreate);
app.put("/update/:_id", checkUserAuth, upload.any(), Controller.officerUpdate);
app.post('/login', validator.body(officerValidator.loginSchema), Controller.login);
app.get("/get/:_id", checkUserAuth, Controller.officerGetById);
app.get("/getAll", checkUserAuth, Controller.getAllOfficers);
app.put("/change-password/:_id", Controller.changePassword);
app.get("/getSupervisor", checkUserAuth, Controller.getSuperviser);
app.get("/getCCR/:adminId", checkUserAuth, Controller.getCCRUsers);
app.delete("/delete/:_id", checkUserAuth, Controller.officerDelete);
app.post("/fire", checkUserAuth, Controller.officerFire);
app.post("/forgot-password",  checkUserAuth, Controller.forgotPassword);
app.post("/verify-otp", checkUserAuth, Controller.verifyOTP);
app.delete("/organization/:id", checkUserAuth, Controller.organizationDelete);
app.get("/organization", checkUserAuth, Controller.officersGetByOrganization);
app.get("/fired", checkUserAuth, Controller.getFiredOfficers);
app.get("/fired-history/:userId", checkUserAuth, Controller.getOfficerFiredHistory);
app.post("/rehire", checkUserAuth, Controller.officerRehire);
app.get("/with-schedules", checkUserAuth, Controller.getOfficersWithSchedules);
app.post("/fcm-token", checkUserAuth, Controller.saveFCMToken);
app.post("/upload-photos", checkUserAuth, upload.array("photos"), Controller.officerPhotos);
app.get("/photos/:userId", checkUserAuth, Controller.getOfficerPhotos);
app.post("/sign-workorder", checkUserAuth, Controller.signToWorkOrder);
app.get("/sign-workorder", checkUserAuth, Controller.getWorkOrderSignature);
app.post("/by-site/:siteId", checkUserAuth, Controller.getOfficersBySite);

module.exports = (app);