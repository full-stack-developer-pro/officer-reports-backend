const express = require("express");
require('dotenv').config();
var app = express();
var bodyParser = require('body-parser');
const cors = require("cors");
const path = require("path");
const processReports = require("./services/reportsEmailSchedulerService");
const sendExpiryReminders = require("./services/cronService");

const port = process.env.PORT

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.json());
app.use(cors());

app.set('view engine', 'ejs');

app.set('services', path.join(__dirname, 'services'));

app.use('/uploads', express.static('uploads'));

processReports();
//sendExpiryReminders();

app.get('/run-cron', async (req, res) => {
    try {
       const silent = req.query.silent === 'true';
        await sendExpiryReminders(silent);
        res.status(200).end();
    } catch (err) {
        console.error('Cron error:', err.message);
        res.status(500).end();
    }
});

app.get('/', (req, res) => {
    res.send('API is working!');
});

//connect database......
require('./db/database').connectdb();

// route
require('./db/routes').set_routes(app)

app.use((err, req, res, next) => {
  if (err && err.error && err.type) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      type: err.type,
      details: err.error.details,
    });
  }
  return res.status(500).json({
    success: false,
    message: 'Internal Server Error',
    error: err.message || 'Unexpected Error'
  });
});

app.listen(port, (req, res) => {
    console.log('Server is listening on Port:', port)
})


