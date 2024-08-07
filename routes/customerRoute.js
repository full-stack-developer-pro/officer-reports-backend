const Controller = require('../controllers/customerController')
const express = require('express');
const app = express();
//const multer = require('multer');
const validator = require('express-joi-validation').createValidator({passError:true})
const userValidator = require('../validatorModels/customerValidator')
// const {checkUserAuth} = require("../middleware/auth")
// const auth = require("../services/roleService")

// const storage = multer.diskStorage({
//     destination: function (req, file, cb) {
//         cb(null, 'uploads');
//     },
//     filename: function (req, file, cb) {
//         cb(null, file.originalname);
//     },
// });

// const upload = multer({ storage: storage });

app.post('/signup', validator.body(userValidator.signUpSchema), Controller.signUp); 
app.post('/login', validator.body(userValidator.loginSchema), Controller.login); 
app.put('/update/:id', Controller.updateUser); 
app.post('/forgot-password', Controller.forgotPassword); 
app.put('/reset-password', Controller.resetPassword); 

module.exports = (app);
