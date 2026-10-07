const Controller = require("../controllers/industryServiceCategoryController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createIndustryServiceCategory);
app.get("/getAll", checkUserAuth, Controller.getAllIndustryServiceCategories);
app.get("/get/:id", checkUserAuth, Controller.getIndustryServiceCategoryById);
app.put("/update/:id", checkUserAuth, Controller.updateIndustryServiceCategory);
app.delete("/delete/:id", checkUserAuth, Controller.deleteIndustryServiceCategory);

module.exports = app;
