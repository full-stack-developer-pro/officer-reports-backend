const Controller = require('../controllers/bookingController')
const express = require('express');
const app = express();
const { checkUserAuth } = require("../middleware/auth")
const auth = require("../services/roleService")

app.post('/create', Controller.createSecurityBooking);
app.post('/verify-payment', Controller.verifyPayment);
app.get('/get', checkUserAuth, Controller.getBookings);
app.get('/filter', checkUserAuth, Controller.filterBookings);

module.exports = (app);