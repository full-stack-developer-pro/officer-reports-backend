const Controller = require('../controllers/userController')
const express = require('express');
const app = express();
//const multer = require('multer');
// const validator = require('express-joi-validation').createValidator({passError:true})
// const campValidator = require('../validateModels/campValidator')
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

//app.post('/campAdd', upload.array('images', 9), Controller.create); // validator.body(campValidator.campAddSchema)

module.exports = (app);