const Controller = require('../controllers/adminController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/adminValidator')
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/login', validator.body(userValidator.loginSchema), Controller.login); 
app.get('/get/:_id', checkUserAuth, auth.admin, Controller.adminGetById); 
app.post('/forgot-password', Controller.forgotPassword); 
app.put('/reset-password', Controller.resetPassword); 
app.post('/forgot-username', Controller.forgotUserName); 
app.post('/site-activity', checkUserAuth, auth.admin, Controller.filterSiteActivityReports); 
app.post('/download-activity-reports', checkUserAuth, auth.admin, Controller.downloadSiteActivityReport); 
app.put('/update/company-info/:_id', 
    checkUserAuth, auth.admin, 
    upload.single("companyLogo"),   
    Controller.adminCompanyInfoAdd);
  
app.delete('/logo-remove/:adminId/:logoId', checkUserAuth, auth.admin, Controller.removeCompanyLogo);

app.get('/get-statistics', checkUserAuth, auth.admin, Controller.getStatistics);
app.get('/get-notifications', checkUserAuth, auth.admin, Controller.getNotifications);
app.put('/update-notification/:id', checkUserAuth, auth.admin, Controller.markNotificationAsRead);

module.exports = (app);
