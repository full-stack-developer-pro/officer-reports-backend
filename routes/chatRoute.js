const Socket = require('../services/socketService')
const express = require('express');
const app = express();
const {checkUserAuth} = require("../middleware/auth")
const auth = require("../services/roleService")


app.get('/get', checkUserAuth, Socket.getChatBetweenUsers); 

module.exports = (app);