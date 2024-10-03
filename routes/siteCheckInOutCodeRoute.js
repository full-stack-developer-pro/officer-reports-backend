const Controller = require('../controllers/siteCheckInOutCodeController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const sitesValidator = require('../validatorModels/sitesValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.admin, Controller.generateQRCode); 
app.put('/update/:id', checkUserAuth, auth.admin, Controller.updateQRCode); 
app.get("/get/:_id", checkUserAuth, auth.admin, Controller.codeGetById);
app.get("/getAll/:clientSiteId", checkUserAuth, auth.admin, Controller.getAllQRCodesByClientSiteId);
app.delete("/delete/:_id", checkUserAuth, auth.admin, Controller.codeDelete);
app.get("/download/:id", checkUserAuth, auth.admin, Controller.downloadQRCode);
app.post("/download-pdf/:clientSiteId", checkUserAuth, auth.admin, Controller.downloadQRCodePDF);

module.exports = (app);