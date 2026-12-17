const Controller = require('../controllers/openEmailController');
const express = require('express');
const app = express();
const { checkUserAuth } = require('../middleware/auth');
const multer = require('multer');

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const extension = (file.originalname || '').split('.').pop().toLowerCase();
        if (['csv', 'xlsx'].includes(extension)) {
            return cb(null, true);
        }

        const error = new Error('Invalid file format. Only CSV and XLSX files are allowed.');
        error.status = 400;
        return cb(error, false);
    },
});

app.post('/create', checkUserAuth, Controller.createOpenEmailLead);
app.post('/bulk-upload', checkUserAuth, upload.single('file'), Controller.bulkCreateOpenEmailLeads);
app.get('/getAll', checkUserAuth, Controller.getAllOpenEmailLeads);
app.get('/get/:id', checkUserAuth, Controller.getOpenEmailLeadById);
app.put('/update/:id', checkUserAuth, Controller.updateOpenEmailLead);
app.delete('/delete/:id', checkUserAuth, Controller.deleteOpenEmailLead);
app.get('/filter', checkUserAuth, Controller.filterOpenEmailLeads);

module.exports = app;