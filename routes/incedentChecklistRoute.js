const Controller = require('../controllers/incedentCheckListController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const maintenanceValidator = require('../validatorModels/maintenanceReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/add', checkUserAuth, auth.superadmin, Controller.incedentChecklistAdd);
app.put('/update/:id', checkUserAuth, auth.superadmin, Controller.incedentChecklistUpdate);
app.get('/get/:_id', checkUserAuth, auth.superadmin, Controller.incedentChecklistGetById);
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllIncedentChecklist);
app.delete('/delete/:_id', checkUserAuth, auth.superadmin, Controller.incedentDelete );
app.get('/getBySiteId/:clientSiteId', checkUserAuth, auth.adminOrOfficer, Controller.incedentChecklistGetBySiteId);


module.exports = (app);