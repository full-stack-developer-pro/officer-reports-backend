const Controller = require("../controllers/subscriptionController");
const express = require("express");
const app = express();
const validator = require("express-joi-validation").createValidator({
  passError: true,
});
const subscriptionValidator = require("../validatorModels/subscriptionValidator");
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

app.post(
  "/add",
  checkUserAuth,
  auth.superadmin,
  validator.body(subscriptionValidator.addSubscriptionSchema),
  Controller.addSubscription,
);
app.get("/get/:id", checkUserAuth, auth.superadmin, Controller.getSubscription);
app.put(
  "/update/:id",
  checkUserAuth,
  auth.superadmin,
  validator.body(subscriptionValidator.updateSubscriptionSchema),
  Controller.updateSubscription,
);
app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getSubscriptions);
app.delete(
  "/delete/:id",
  checkUserAuth,
  auth.superadmin,
  Controller.deleteSubscription,
);
app.put(
  "/duration-update/:id",
  checkUserAuth,
  auth.superadmin,
  Controller.addDuration,
);

module.exports = app;
