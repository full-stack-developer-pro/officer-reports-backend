const Controller = require("../controllers/siteMemoController");
const express = require("express");
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require("../services/multerService");

app.post("/create", checkUserAuth, upload.single("memo_pdf"), Controller.createSiteMemo);
app.get("/getAll", checkUserAuth, Controller.getSiteMemos);

module.exports = (app);