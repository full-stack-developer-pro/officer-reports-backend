const Controller = require("../controllers/followUpScriptController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createFollowUpScript);
app.get("/getAll", checkUserAuth, Controller.getAllFollowUpScripts);
app.get("/get/:id", checkUserAuth, Controller.getFollowUpScriptById);
app.get("/getByIndustry/:industryId", checkUserAuth, Controller.getByIndustryId);
app.put("/update/:id", checkUserAuth, Controller.updateFollowUpScript);
app.delete("/delete/:id", checkUserAuth, Controller.deleteFollowUpScript);

module.exports = app;
