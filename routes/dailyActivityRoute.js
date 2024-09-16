const Controller = require('../controllers/dailyActivityReportController')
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


app.post('/add',  upload.array('attachments', 10),  validator.body(dailyReportValidator.addDailyActivityReportSchema), Controller.addDailyActivityReport);
app.put('/update/:_id',  upload.array('attachments', 10), Controller.updateDailyActivityReport);  
app.get('/get/:_id', Controller.dailyActivityReportGetById);  
app.get('/getAll', Controller.getAllDailyActivityReports);  
app.delete('/delete/:_id', Controller.dailyActivityReportDelete); 

module.exports = (app);