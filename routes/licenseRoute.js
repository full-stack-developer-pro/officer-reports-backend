const Controller = require("../controllers/licenseController");
const express = require("express");
const app = express();
const validator = require("express-joi-validation").createValidator({
  passError: true,
});
const licenseValidator = require("../validatorModels/licenseValidator");
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

app.post(
  "/add",
  checkUserAuth,
  auth.superadmin,
  validator.body(licenseValidator.addLicenseSchema),
  Controller.addLicense,
);

app.get("/get/:id", checkUserAuth, auth.superadmin, Controller.getLicense);

app.put(
  "/update/:id",
  checkUserAuth,
  auth.superadmin,
  validator.body(licenseValidator.updateLicenseSchema),
  Controller.updateLicense,
);

app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getLicenses);

app.delete(
  "/delete/:id",
  checkUserAuth,
  auth.superadmin,
  Controller.deleteLicense,
);

app.put(
  "/duration-update/:id",
  checkUserAuth,
  auth.superadmin,
  Controller.addDuration,
);

module.exports = app;
