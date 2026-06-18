const Controller = require("../controllers/automationEmailController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");


app.post('/create', checkUserAuth, Controller.createAutomatedEmail);
app.get('/get', checkUserAuth, Controller.getAutomatedEmail);

module.exports = (app);