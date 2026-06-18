const Controller = require("../controllers/automationEmailController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");


app.post('/create', checkUserAuth, Controller.createAutomatedEmail);
app.get('/getAll', checkUserAuth, Controller.getAllAutomatedEmails);
app.get('/get/:id', checkUserAuth, Controller.getAutomatedEmailById);
app.put('/update/:id', checkUserAuth, Controller.updateAutomatedEmail);
app.delete('/delete/:id', checkUserAuth, Controller.deleteAutomatedEmail);

module.exports = (app);