const Controller = require("../controllers/industryController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createIndustry);
app.get("/getAll", checkUserAuth, Controller.getAllIndustries);
app.get("/get/:id", checkUserAuth, Controller.getIndustryById);
app.put("/update/:id", checkUserAuth, Controller.updateIndustry);
app.delete("/delete/:id", checkUserAuth, Controller.deleteIndustry);

module.exports = app;
