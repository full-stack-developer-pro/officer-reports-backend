const Controller = require("../controllers/siteMemoController");
const express = require("express");
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require("../services/multerService");

app.post("/create", checkUserAuth, Controller.createSiteMemo);
app.get("/getAll", checkUserAuth, Controller.getSiteMemos);
app.get("/getAllWithStatus", checkUserAuth, Controller.getOfficersWithSiteMemo);
app.get("/get/:siteId", checkUserAuth, Controller.getSiteMemoBySiteId);
app.get("/getBySiteId/:siteId", checkUserAuth, Controller.getOfficersWithSiteMemo);

module.exports = (app);