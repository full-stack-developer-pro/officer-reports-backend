const Controller = require('../controllers/commentsController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const commentValidator = require('../validatorModels/commentValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.superadmin, validator.body(commentValidator.commentSchema), Controller.addComment); 
app.get('/get/:reportId', checkUserAuth, auth.superadmin, Controller.getComments);

module.exports = (app);