const express = require("express");
const app = express();
const Controller = require("../controllers/teamMemberController");
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");

app.post("/add", checkUserAuth, auth.activityAdmin, Controller.createTeamMember);
app.post("/create", checkUserAuth, auth.activityAdmin, Controller.createTeamMember);
app.get("/getAll", checkUserAuth, auth.activityAdmin, Controller.getAllTeamMembers);
app.get("/get/:id", checkUserAuth, Controller.getTeamMemberById);
app.put("/update/:id", checkUserAuth, auth.activityAdmin, Controller.updateTeamMember);
app.delete("/delete/:id", checkUserAuth, auth.activityAdmin, Controller.deleteTeamMember);
app.put("/toggle-status/:id", checkUserAuth, auth.activityAdmin, Controller.toggleStatus);

module.exports = app;
