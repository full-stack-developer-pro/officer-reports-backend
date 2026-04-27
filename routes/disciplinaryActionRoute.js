const Controller = require('../controllers/disciplinaryActionController');
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/create', checkUserAuth, Controller.createDisciplinaryAction);
app.get('/get/:id', checkUserAuth, Controller.getDisciplinaryActionById);
app.get('/getAll', checkUserAuth, Controller.getAllDisciplinaryActions);
app.put('/update/:id', checkUserAuth, Controller.updateDisciplinaryAction);
app.delete('/delete/:id', checkUserAuth, Controller.deleteDisciplinaryAction);
app.get('/getByOfficer/:officerId', checkUserAuth, Controller.getDisciplinaryActionsByOfficerId);

module.exports = (app);