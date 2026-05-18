const Controller = require('../controllers/contractController');
const express = require('express');
const app = express();
const { checkUserAuth } = require('../middleware/auth');

app.post('/create', checkUserAuth, Controller.createContractor);
app.get('/getAll', checkUserAuth, Controller.getAllContractors);
app.get('/get/:id', checkUserAuth, Controller.getContractorById);
app.put('/update/:id', checkUserAuth, Controller.updateContractor);
app.delete('/delete/:id', checkUserAuth, Controller.deleteContractor);
app.get('/filter', checkUserAuth, Controller.filterContractors);

module.exports = app;