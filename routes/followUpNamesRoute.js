const Controller = require("../controllers/followUpNamesController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createFollowUpName);
app.get("/getAll", checkUserAuth, Controller.getFollowUpNames);
app.get("/get/:id", checkUserAuth, Controller.getById);
app.put("/update/:id", checkUserAuth, Controller.updateFollowUpName);
app.delete("/delete/:id", checkUserAuth, Controller.deleteFollowUpName);

module.exports = (app);