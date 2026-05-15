const Controller = require("../controllers/emailEnquiryLeadsController");
const express = require("express");
const app = express();
const checkUserAuth = require("../middleware/auth").checkUserAuth;

app.post("/create", Controller.createEmailEnquiryLead);
app.get("/getAll", checkUserAuth, Controller.getEmailEnquiryLeads);
app.get("/get/:id", checkUserAuth, Controller.getEmailEnquiryLeadById);
app.get("/filter", checkUserAuth, Controller.filterEmailEnquiryLeads);
app.put("/update/:id", checkUserAuth, Controller.updateEmailEnquiryLead);
app.delete("/delete/:id", checkUserAuth, Controller.deleteEmailEnquiryLead);

module.exports = (app);