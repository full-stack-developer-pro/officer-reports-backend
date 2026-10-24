const express = require("express");
const app = express();
const Controller = require("../controllers/cityController");
const { checkUserAuth, optionalAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createCity);
app.post("/bulkCreate", checkUserAuth, Controller.bulkCreateCities);
app.get("/getAll", optionalAuth, Controller.getAllCities);
app.get("/getByCounty/:countyId", optionalAuth, Controller.getCitiesByCounty);
app.get("/get/:id", optionalAuth, Controller.getCityById);
app.put("/update/:id", checkUserAuth, Controller.updateCity);
app.delete("/delete/:id", checkUserAuth, Controller.deleteCity);

module.exports = app;
