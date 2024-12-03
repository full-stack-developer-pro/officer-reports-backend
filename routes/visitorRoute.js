const Controller = require('../controllers/visitorController')
const express = require('express');
const app = express();
const multer = require('multer');
const validator = require('express-joi-validation').createValidator({passError:true})
const typeValidator = require('../validatorModels/typeValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads');
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const upload = multer({ storage: storage });


app.post('/add', checkUserAuth, auth.officer, upload.array("attachments", 20), Controller.visitorLogCreate); 
app.get("/get/:_id", checkUserAuth, auth.adminOrOfficer, Controller.visitorLogGetById);
app.get("/getAll", checkUserAuth, auth.admin, Controller.getAllVisitorLogs);
app.get("/getByUserId/:userId", checkUserAuth, auth.officer, Controller.getAllVisitorLogsByUserId);
app.put("/check-out/:id", checkUserAuth, auth.officer, Controller.visitorCheckOut);
app.put("/update/:id", checkUserAuth, auth.admin, upload.array("attachments", 20), Controller.updateAttachments);
app.delete("/remove-file/:reportId/:attachmentId", checkUserAuth, auth.adminOrOfficer, Controller.removeAttachment);
app.delete("/delete/:_id", checkUserAuth, auth.admin, Controller.visitorLogDelete);
app.post("/filter", checkUserAuth, auth.admin, Controller.filterVisitorReports);
app.post("/download", checkUserAuth, auth.admin, Controller.downloadFile);

module.exports = (app);