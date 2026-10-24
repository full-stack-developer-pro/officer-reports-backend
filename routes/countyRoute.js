const express = require("express");
const app = express();
const Controller = require("../controllers/countyController");
const { checkUserAuth, optionalAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createCounty);
app.get("/getAll", optionalAuth, Controller.getAllCounties);
app.get("/getWithCities", optionalAuth, Controller.getCountiesWithCities);
app.get("/get/:id", optionalAuth, Controller.getCountyById);
app.put("/update/:id", checkUserAuth, Controller.updateCounty);
app.delete("/delete/:id", checkUserAuth, Controller.deleteCounty);

module.exports = app;
