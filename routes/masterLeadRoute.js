const Controller = require("../controllers/masterLeadController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/create", checkUserAuth, Controller.createMasterLead);
app.get("/getAll", checkUserAuth, Controller.getAllMasterLeads);
app.get("/get/:id", checkUserAuth, Controller.getMasterLeadById);
app.put("/update/:id", checkUserAuth, Controller.updateMasterLead);
app.delete("/delete/:id", checkUserAuth, Controller.deleteMasterLead);
app.post("/check-existing", checkUserAuth, Controller.checkExistingContact);
app.get("/check-existing", checkUserAuth, Controller.checkExistingContact);

// Master lead activity log routes
app.get("/activities", checkUserAuth, Controller.getAllMasterLeadActivities);
app.get("/activity/:masterLeadId", checkUserAuth, Controller.getMasterLeadActivities);

module.exports = app;
