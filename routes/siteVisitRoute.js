const Controller = require('../controllers/siteVisitController')
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/create', checkUserAuth, Controller.addSiteVisit); 
app.get('/get', checkUserAuth, auth.superadmin, Controller.getSiteVisits); 

module.exports = (app);