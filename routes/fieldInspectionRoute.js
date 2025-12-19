const Controller = require('../controllers/fieldInspectionController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const dailyReportValidator = require('../validatorModels/dailyActivityReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const upload = require('../services/multerService');

app.post('/add', checkUserAuth, auth.officer, upload.fields([
    { name: 'officerAttachments' },
    { name: 'vehicleAttachments' }
]), Controller.fieldInspectionAdd);

app.put('/update/:id', checkUserAuth, auth.superadmin, upload.fields([
    { name: 'officerAttachments' },
    { name: 'vehicleAttachments' }
]), Controller.fieldInspectionUpdate);


app.get('/get/:_id',  checkUserAuth, auth.superadmin, Controller.fieldInspectionGetById );
app.get('/getAll', checkUserAuth, auth.superadmin, Controller.getAllfieldInspections );
app.delete('/delete/:_id', checkUserAuth, auth.superadmin, Controller.fieldInspectionDelete );
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, auth.superadmin, Controller.removeAttachment );
app.post('/filter', checkUserAuth, auth.superadmin, Controller.filterFieldInspections );

module.exports = (app);