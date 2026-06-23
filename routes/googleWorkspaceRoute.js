const Controller = require("../controllers/googleWorkspaceController");
const express = require('express');
const router = express.Router();
const { checkUserAuth } = require("../middleware/auth");
const upload = require("../services/multerService");

router.get('/login', checkUserAuth, Controller.login)
router.get('/callback', checkUserAuth, Controller.callback);
router.get('/emails-get', checkUserAuth, Controller.getEmails);
router.get('/email-get/:id', checkUserAuth, Controller.getEmail);

module.exports = router;