const Controller = require('../controllers/postOrderController')
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');

app.put('/add/:siteId', checkUserAuth, auth.superadmin, upload.single('image'), Controller.postOrder);

module.exports = (app);