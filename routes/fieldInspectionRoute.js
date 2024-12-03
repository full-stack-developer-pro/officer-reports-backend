const Controller = require('../controllers/fieldInspectionController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const dailyReportValidator = require('../validatorModels/dailyActivityReportValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")
const multer = require('multer');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads');
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const upload = multer({ storage: storage });

app.post('/add', checkUserAuth, auth.officer, upload.fields([
    { name: 'officerAttachments', maxCount: 20 },
    { name: 'vehicleAttachments', maxCount: 20 }
]), Controller.fieldInspectionAdd);

app.put('/update/:id', checkUserAuth, auth.admin, upload.fields([
    { name: 'officerAttachments', maxCount: 20 },
    { name: 'vehicleAttachments', maxCount: 20 }
]), Controller.fieldInspectionUpdate);


app.get('/get/:_id',  checkUserAuth, auth.admin, Controller.fieldInspectionGetById );
app.get('/getAll', checkUserAuth, auth.admin, Controller.getAllfieldInspections );
app.delete('/delete/:_id', checkUserAuth, auth.admin, Controller.fieldInspectionDelete );
app.delete('/file/remove/:reportId/:attachmentId', checkUserAuth, auth.admin, Controller.removeAttachment );
app.post('/filter', checkUserAuth, auth.admin, Controller.filterFieldInspections );
app.post('/download', checkUserAuth, auth.admin, Controller.downloadFile );

module.exports = (app);