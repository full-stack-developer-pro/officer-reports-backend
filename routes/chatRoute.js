const Socket = require('../services/socketService')
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService");
const upload = require('../services/multerService');
const GroupChatController = require("../controllers/groupChatController");


app.get('/get', checkUserAuth, Socket.getChatBetweenUsers); 
app.get('/unread-counts', checkUserAuth, Socket.getUnreadCounts);
app.get('/role-messages/:peerId', checkUserAuth, Socket.getRoleChatMessages);
app.post('/file-send', checkUserAuth, upload.single("file"), Socket.fileSend);
app.post('/groups', checkUserAuth, GroupChatController.createGroup);
app.get('/groups', checkUserAuth, GroupChatController.getGroups);
app.get('/groups/unread-counts', checkUserAuth, GroupChatController.getUnreadCounts);
app.get('/groups/:groupId/messages', checkUserAuth, GroupChatController.getMessages);
app.post('/groups/:groupId/members', checkUserAuth, GroupChatController.addMembers);

module.exports = (app);