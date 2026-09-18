const Controller = require("../controllers/adminNoteController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");

app.post("/send", checkUserAuth, Controller.sendAdminNote);
app.get("/get", checkUserAuth, Controller.getAdminNotes);

module.exports = app;
