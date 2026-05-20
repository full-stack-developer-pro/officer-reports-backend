const bufferModule = require("buffer");
if (!bufferModule.SlowBuffer) {
  bufferModule.SlowBuffer = bufferModule.Buffer;
}

const express = require("express");
require("dotenv").config();
var app = express();
var bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");
const http = require("http");
const rateLimit = require("express-rate-limit");
const socket = require("./services/socketManager");
require("./services/cronService");
require("./services/reportsEmailSchedulerService");
//require("./services/reminderCron");

const morgan = require("morgan");
const helmet = require("helmet");

const port = process.env.PORT;
const server = http.createServer(app);

const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 100,
  message: "Too many requests, please try again later.",
});

app.use(helmet());
// app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.use(limiter);
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cors());
app.use("/uploads", express.static("uploads"));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.get("/", (req, res) => {
  const currentHour = new Date().getHours();
  let greeting = "Welcome";

  if (currentHour < 12) greeting = "Good Morning";
  else if (currentHour < 18) greeting = "Good Afternoon";
  else greeting = "Good Evening";

  res.render("dashboard", {
    title: "Welcome From Backend!",
    status: "API is working!",
    timestamp: new Date().toLocaleString(),
    greeting,
  });
});

//connect database......
require("./db/database").connectdb();

// route
require("./db/routes").set_routes(app);

app.use((err, req, res, next) => {
  console.error("Global Error Handler:", err);

  let statusCode = err.status || 500;
  let errorMessage = err.message || "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    message: errorMessage,
    error: errorMessage,
    details: err.details || err.error || null,
  });
});

socket.init(server);

server.listen(port, () => {
  console.log("Server is listening on Port:", port);
});
