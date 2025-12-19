const Controller = require('../controllers/postOrderController')
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");

app.put('/add/:siteId', checkUserAuth, auth.superadmin, Controller.postOrder);

module.exports = (app);