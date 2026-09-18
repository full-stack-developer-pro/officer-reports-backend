const Controller = require("../controllers/siteMemoContentController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

app.post("/create", checkUserAuth, auth.superadmin, Controller.createMemoContent);
app.get("/get/:siteId", checkUserAuth, Controller.getMemoContentBySite);
app.get("/getAll", checkUserAuth, auth.superadmin, Controller.getAllMemoContent);
app.get("/getAllWithStatus", checkUserAuth, auth.superadmin, Controller.getOfficersWithMemoContent);
app.post("/sign/:memoId", checkUserAuth, auth.officer, Controller.signMemoContent);
app.put("/update/:memoId", checkUserAuth, auth.superadmin, Controller.updateMemoContent);
app.delete("/delete/:memoId", checkUserAuth, auth.superadmin, Controller.deleteMemoContent);

module.exports = app;
