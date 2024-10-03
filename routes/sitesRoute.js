const Controller = require('../controllers/sitesController')
const express = require('express');
const app = express();
const validator = require('express-joi-validation').createValidator({passError:true})
const sitesValidator = require('../validatorModels/sitesValidator');
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.post('/add', validator.body(sitesValidator.sitesAddSchema), Controller.addSite); 
app.put('/update/:siteId', Controller.updateSite); 
app.get("/get/:_id", Controller.siteGetById);
app.get("/getAll", Controller.getAllSites);
app.delete("/delete/:_id", Controller.siteDelete);

app.get("/getMaps", Controller.getMaps);

app.get("/getForAttendence/:_id", Controller.siteAndUserLocationCheck);

module.exports = (app);