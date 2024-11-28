const Controller = require('../controllers/incedentCheckListController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const maintenanceValidator = require('../validatorModels/maintenanceReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/add', checkUserAuth, auth.admin, Controller.incedentChecklistAdd);
app.put('/update/:id', checkUserAuth, auth.admin, Controller.incedentChecklistUpdate);
app.get('/get/:_id', checkUserAuth, auth.admin, Controller.incedentChecklistGetById);
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllIncedentChecklist);
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.incedentDelete );
app.get('/getBySiteId/:clientSiteId', checkUserAuth, auth.adminOrOfficer, Controller.incedentChecklistGetBySiteId);


module.exports = (app);