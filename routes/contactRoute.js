const Controller = require('../controllers/contactController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true })
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');


app.post('/add', checkUserAuth,
    upload.fields([
        { name: 'contracts' },
        { name: 'ndas' },
        { name: 'postOrders' },
        { name: 'photos' },
        { name: 'complianceDocs' }
    ]),
    Controller.addContact);
app.get('/get/:id', checkUserAuth, Controller.getContactById);
app.get('/getAll', checkUserAuth, Controller.getContacts);
app.put('/update/:id', checkUserAuth,
    upload.fields([
        { name: 'contracts' },
        { name: 'ndas' },
        { name: 'postOrders' },
        { name: 'photos' },
        { name: 'complianceDocs' }
    ]),
    Controller.updateContact);
app.delete('/delete/:id', checkUserAuth, Controller.deleteContact);
app.post('/pdf-generate', upload.single('pdf'), Controller.generateContactsDetailsPDF);

module.exports = (app);