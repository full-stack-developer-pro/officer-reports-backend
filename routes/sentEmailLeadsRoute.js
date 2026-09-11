const Controller = require('../controllers/sentEmailController');
const express = require('express');
const app = express();
const { checkUserAuth } = require('../middleware/auth');

app.post('/create', checkUserAuth, Controller.createSentEmailLead);
app.get('/getAll', checkUserAuth, Controller.getAllSentEmailLeads);
app.get('/get/:id', checkUserAuth, Controller.getSentEmailLeadById);
app.put('/update/:id', checkUserAuth, Controller.updateSentEmailLead);
app.delete('/delete/:id', checkUserAuth, Controller.deleteSentEmailLead);
app.get('/filter', checkUserAuth, Controller.filterSentEmailLeads);

module.exports = app;
