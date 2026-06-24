const express = require("express");
const app = express();
const Controller = require("../controllers/prospectClientDocController");
const checkUserAuth = require("../middleware/auth").checkUserAuth;

app.get("/getAll", checkUserAuth, Controller.getAllProspectClientDocs);
app.get("/get/:id", checkUserAuth, Controller.getProspectClientDocById);
app.post("/create", checkUserAuth, Controller.createProspectClientDoc);
app.put("/update/:id", checkUserAuth, Controller.updateProspectClientDoc);
app.delete("/delete/:id", checkUserAuth, Controller.deleteProspectClientDoc);

module.exports = app;
