const express = require("express");
const app = express();
const Controller = require("../controllers/teamMemberActivityController");
const { checkUserAuth } = require("../middleware/auth");
const auth = require("../services/roleService");
const upload = require("../services/multerService");

// Team member creates an activity (with multipart files)
app.post("/add", checkUserAuth, upload.array("files"), Controller.addActivity);
app.post("/create", checkUserAuth, upload.array("files"), Controller.addActivity);

// Admin changes status: approved, rejected (reason), needs_modification (comments)
app.put("/status/:id", checkUserAuth, auth.activityAdmin, Controller.updateStatus);
app.put("/update-status/:id", checkUserAuth, auth.activityAdmin, Controller.updateStatus);

// Team member resubmits activity (saves revision history, updates files/notes, resets to pending)
app.put("/resubmit/:id", checkUserAuth, upload.array("files"), Controller.resubmitActivity);

// Get activities
app.get("/getAll", checkUserAuth, Controller.getAllActivities);
app.get("/my-activities", checkUserAuth, Controller.getMyActivities);
app.get("/stats", checkUserAuth, Controller.getActivityStats);
app.get("/get/:id", checkUserAuth, Controller.getActivityById);

// Update pending activity / delete / remove file
app.put("/update/:id", checkUserAuth, upload.array("files"), Controller.updateActivity);
app.delete("/delete/:id", checkUserAuth, Controller.deleteActivity);
app.delete("/file/remove/:activityId/:fileId", checkUserAuth, Controller.removeFile);

module.exports = app;
