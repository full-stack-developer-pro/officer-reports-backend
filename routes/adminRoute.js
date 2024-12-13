const Controller = require('../controllers/adminController')
const express = require('express');
const app = express();
const multer = require('multer');
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/adminValidator')
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads');
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const upload = multer({ storage: storage });

app.post('/signup', validator.body(userValidator.signUpSchema), Controller.signUp); 
app.post('/login', validator.body(userValidator.loginSchema), Controller.login); 
app.get('/get/:_id', checkUserAuth, auth.admin, Controller.adminGetById); 
app.put('/update/:id', checkUserAuth, auth.admin, Controller.updateAdmin); 
app.post('/forgot-password', Controller.forgotPassword); 
app.put('/reset-password', Controller.resetPassword); 
app.post('/forgot-username', Controller.forgotUserName); 
app.post('/filter/siteActivity', Controller.filterSiteActivityReports); 
app.put('/update/company-info/:_id', 
    checkUserAuth, auth.admin, 
    upload.single("companyLogo"), 
    validator.body(userValidator.companyInfoSchema),
    Controller.adminCompanyInfoAdd);
  
app.delete('/logo-remove/:adminId/:logoId', checkUserAuth, auth.admin, Controller.removeCompanyLogo);     

module.exports = (app);
