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

app.post('/add', upload.fields([
    { name: 'officerAttachments', maxCount: 20 },
    { name: 'vehicleAttachments', maxCount: 20 }
]), Controller.fieldInspectionAdd);

app.put('/update/:id', upload.fields([
    { name: 'officerAttachments', maxCount: 20 },
    { name: 'vehicleAttachments', maxCount: 20 }
]), Controller.fieldInspectionUpdate);

app.get('/get/:_id', Controller.fieldInspectionGetById );
app.get('/getAll', Controller.getAllfieldInspections );
app.delete('/delete/:_id', Controller.fieldInspectionDelete );


module.exports = (app);