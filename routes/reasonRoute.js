const Controller = require("../controllers/reasonController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createReasons);
app.get("/getAll", checkUserAuth, Controller.getAllReasons);
app.get("/get/:id", checkUserAuth, Controller.getReasonById);
app.put("/update/:id", checkUserAuth, Controller.updateReason);
app.delete("/delete/:id", checkUserAuth, Controller.deleteReason);

module.exports = app;
