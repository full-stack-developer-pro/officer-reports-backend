const Controller = require("../controllers/phoneCallLeadsController");
const express = require("express");
const app = express();
const checkUserAuth = require("../middleware/auth").checkUserAuth;

app.post("/create", Controller.createPhoneCallLead);
app.get("/getAll", checkUserAuth, Controller.getPhoneCallLeads);
app.get("/get/:id", checkUserAuth, Controller.getById);
app.get("/filter", checkUserAuth, Controller.filterPhoneCallLeads);
app.put("/update/:id", checkUserAuth, Controller.updatePhoneCallLead);
app.delete("/delete/:id", checkUserAuth, Controller.deletePhoneCallLead);

module.exports = (app);