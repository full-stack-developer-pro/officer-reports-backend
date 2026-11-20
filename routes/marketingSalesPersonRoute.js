const express = require("express");
const Controller = require("../controllers/marketingSalesPersonController");
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

const app = express();

app.post("/create", checkUserAuth, Controller.createMarketingSalesPerson);
app.get("/getAll", checkUserAuth, Controller.getAllMarketingSalesPersons);
app.get("/get/:id", checkUserAuth, Controller.getMarketingSalesPersonById);
app.put("/update/:id", checkUserAuth, Controller.updateMarketingSalesPerson);
app.delete("/delete/:id", checkUserAuth, Controller.deleteMarketingSalesPerson);
app.put("/toggle-status/:id", checkUserAuth, Controller.toggleMarketingSalesPersonStatus);

module.exports = app;
