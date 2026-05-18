const Controller = require('../controllers/openEmailController');
const express = require('express');
const app = express();
const { checkUserAuth } = require('../middleware/auth');

app.post('/create', checkUserAuth, Controller.createOpenEmailLead);
app.get('/getAll`', checkUserAuth, Controller.getAllOpenEmailLeads);
app.get('/get/:id', checkUserAuth, Controller.getOpenEmailLeadById);
app.put('/update/:id', checkUserAuth, Controller.updateOpenEmailLead);
app.delete('/delete/:id', checkUserAuth, Controller.deleteOpenEmailLead);
app.get('/filter', checkUserAuth, Controller.filterOpenEmailLeads);

module.exports = app;