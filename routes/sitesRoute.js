const Controller = require('../controllers/sitesController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({ passError: true })
const sitesValidator = require('../validatorModels/sitesValidator');
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', checkUserAuth, auth.superadmin, Controller.addSite);
app.put('/update/:siteId', checkUserAuth, Controller.updateSite);
app.get("/get/:_id", Controller.siteGetById);
app.get("/getAll", checkUserAuth, Controller.getAllSites);
app.delete("/delete/:_id", checkUserAuth, auth.superadmin, Controller.siteDelete);
app.get("/getByClientId/:clientId", checkUserAuth, auth.superadmin, Controller.siteGetByClientId);
app.get("/getMaps", Controller.getMaps);

app.get("/getForAttendence/:_id", Controller.siteAndUserLocationCheck);
app.get('/officer/:officerId', checkUserAuth, Controller.getAssignedSites);
app.get('/posts/:siteId', Controller.getAvailableSitePosts);
app.get('/schedule-coverage/:siteId', checkUserAuth, Controller.getSiteScheduleCoverage);

module.exports = (app);