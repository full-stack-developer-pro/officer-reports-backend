const Controller = require("../controllers/uploadedLeadsController");
const express = require("express");
const app = express();
const { checkUserAuth } = require("../middleware/auth");
const multer = require("multer");
const jwt = require("jsonwebtoken");

// Memory storage for CSV / Excel file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
        const ext = (file.originalname || "").split(".").pop().toLowerCase();
        if (
            ["csv", "xlsx", "xls"].includes(ext) ||
            file.mimetype.includes("sheet") ||
            file.mimetype.includes("csv") ||
            file.mimetype.includes("excel")
        ) {
            cb(null, true);
        } else {
            const error = new Error("Invalid file format. Only CSV, XLSX, and XLS files are allowed.");
            error.status = 400;
            cb(error, false);
        }
    },
});

// Optional auth helper: populates req.info if token is present, but doesn't block if absent
const optionalAuth = (req, res, next) => {
    const { authorization } = req.headers;
    if (authorization && authorization.startsWith("Bearer")) {
        try {
            const token = authorization.split(" ")[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.info = decoded;
        } catch (err) {
            // Optional auth continues even if token expired or invalid
        }
    }
    next();
};

// 1. Upload CSV or XLSX file (supports field names 'file', 'csv', 'excel', or 'upload')
app.post("/upload", optionalAuth, upload.any(), Controller.uploadLeads);
app.post("/upload-file", optionalAuth, upload.any(), Controller.uploadLeads);

// 2. Lead management routes
app.get("/getAll", optionalAuth, Controller.getAllUploadedLeads);
app.get("/get/:id", optionalAuth, Controller.getUploadedLeadById);
app.post("/create", optionalAuth, Controller.createUploadedLead);
app.put("/update/:id", optionalAuth, Controller.updateUploadedLead);
app.delete("/delete/:id", checkUserAuth, Controller.deleteUploadedLead);

// 3. Download tracking & Section endpoints
// Section 1: Non-downloaded entries
app.get("/not-downloaded", optionalAuth, Controller.getNotDownloadedLeads);

// Section 2: Downloaded entries (includes downloadedAt date)
app.get("/downloaded", optionalAuth, Controller.getDownloadedLeads);

// Export entries to Excel/CSV with count range filter (automatically marks as isDownloaded: true)
app.get("/export", optionalAuth, Controller.exportLeads);
app.post("/export", optionalAuth, Controller.exportLeads);

// Manage download status via API
app.post("/mark-downloaded", optionalAuth, Controller.markLeadsAsDownloaded);
app.post("/reset-downloaded", optionalAuth, Controller.resetDownloadedStatus);

// 4. Helper routes
app.get("/check-email", Controller.checkEmailExists);
app.post("/check-email", Controller.checkEmailExists);

module.exports = app;
