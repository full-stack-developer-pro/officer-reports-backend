const Socket = require('../services/socketService')
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');


app.get('/get', checkUserAuth, Socket.getChatBetweenUsers); 
app.get('/unread-counts', checkUserAuth, Socket.getUnreadCounts);
app.get('/role-messages/:peerId', checkUserAuth, Socket.getRoleChatMessages);
app.post('/file-send', checkUserAuth, upload.single("file"), Socket.fileSend);

module.exports = (app);