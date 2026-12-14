const Controller = require("../controllers/keywordController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createKeywords);
app.get("/getAll", checkUserAuth, Controller.getAllKeywords);
app.get("/get/:id", checkUserAuth, Controller.getKeywordById);
app.put("/update/:id", checkUserAuth, Controller.updateKeyword);
app.delete("/delete/:id", checkUserAuth, Controller.deleteKeyword);

module.exports = app;
