const Controller = require('../controllers/adminController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/adminValidator')
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.post('/login', validator.body(userValidator.loginSchema), Controller.login); 
app.get('/get/:_id', checkUserAuth, auth.superadmin, Controller.adminGetById); 
app.get('/get-admins', checkUserAuth, auth.superadmin, Controller.getAdmins);
app.post('/forgot-password', Controller.forgotPassword); 
app.put('/reset-password', Controller.resetPassword); 
app.post('/forgot-username', Controller.forgotUserName); 
app.post('/site-activity', checkUserAuth, auth.superadmin, Controller.filterSiteActivityReports); 
app.post('/download-activity-reports', checkUserAuth, auth.superadmin, Controller.downloadSiteActivityReport); 
app.put('/update/company-info/:_id', 
    checkUserAuth, auth.superadmin, 
    upload.single("companyLogo"),   
    Controller.adminCompanyInfoAdd);
  
app.delete('/logo-remove/:adminId/:logoId', checkUserAuth, auth.superadmin, Controller.removeCompanyLogo);

app.get('/get-statistics', checkUserAuth, auth.superadmin, Controller.getStatistics);
app.get('/get-notifications', checkUserAuth, auth.superadmin, Controller.getNotifications);
app.get('/quote-reminder-notifications', checkUserAuth, Controller.getQuoteAndReminderNotifications);
app.put('/update-notification/:id', checkUserAuth, auth.superadmin, Controller.markNotificationAsRead);
app.post('/workorder-content', checkUserAuth, Controller.workOrderContentAdd);
app.put('/workorder-content/:organizationId', checkUserAuth, Controller.workOrderContentUpdate);
app.get('/workorder-content/:organizationId', checkUserAuth, Controller.getWorkOrderContent);

app.get('/leads-panel-statistics', checkUserAuth, Controller.getLeadsPanelDashboardStatistics);

module.exports = (app);
