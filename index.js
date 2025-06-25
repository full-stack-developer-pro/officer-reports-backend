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

// app.get('/run-cron', async (req, res) => {
//     try {
//         await sendExpiryReminders();
//         res.send('OK');
//     } catch (err) {
//         console.error('Error running cron:', err);
//         res.status(500).send('Error');
//     }
// });

app.get('/run-cron', async (req, res) => {
    try {
        await sendExpiryReminders(true);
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
    if (err && err.error && err.error.message) {
        res.status(400).send({ sucees: false, message: err.error.message })
    } else {
        next()
    }
})
app.listen(port, (req, res) => {
    console.log('Server is listening on Port:', port)
})


