const Controller = require("../controllers/insuranceController");
const express = require("express");
const app = express();
const validator = require("express-joi-validation").createValidator({
  passError: true,
});
const insuranceValidator = require("../validatorModels/insuranceValidator");
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

app.post(
  "/add",
  checkUserAuth,
  auth.superadmin,
  validator.body(insuranceValidator.addInsuranceSchema),
  Controller.addInsurance,
);

app.get("/get/:id", checkUserAuth, auth.superadmin, Controller.getInsurance);

app.put(
  "/update/:id",
  checkUserAuth,
  auth.superadmin,
  validator.body(insuranceValidator.updateInsuranceSchema),
  Controller.updateInsurance,
);

app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getInsurances);

app.delete(
  "/delete/:id",
  checkUserAuth,
  auth.superadmin,
  Controller.deleteInsurance,
);

app.put(
  "/duration-update/:id",
  checkUserAuth,
  auth.superadmin,
  Controller.addDuration,
);

module.exports = app;
