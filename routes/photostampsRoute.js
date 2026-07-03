const express = require('express');
const router = express.Router();
const { checkUserAuth } = require('../middleware/auth');
const upload = require('../services/multerService');
const photostampsController = require('../controllers/photostampsController');

router.post('/add', checkUserAuth, upload.array('attachments'), photostampsController.createPhotoStamp);
router.get('/get', checkUserAuth, photostampsController.getPhotoStampsBySiteId);
router.get('/get/:id', checkUserAuth, photostampsController.getPhotoStampById);
router.delete('/delete/:id', checkUserAuth, photostampsController.deletePhotoStamp);

module.exports = router;
