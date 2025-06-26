const mongoose = require("mongoose");
// require("dotenv").config();
const envPath = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
require('dotenv').config({ path: envPath });
const path = require("path");

const isProduction = process.env.NODE_ENV === "production";

let url;
let options = {};

if (isProduction) {
  const certPath = path.resolve(__dirname, "../rds-combined-ca-bundle.pem");

  url = `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@${process.env.DB_HOST}:27017/${process.env.DB_NAME}?tls=true&tlsCAFile=${encodeURIComponent(certPath)}&authSource=admin&retryWrites=false`;
  options = {
    ssl: true,
  };
} else {
  url = process.env.MONGO_URL_DEVLOPMENT;
}

module.exports.connectdb = async () => {
  try {
    await mongoose.connect(url, options);
    console.log("Database Connected Successfully!");
  } catch (error) {
    console.error("Database connection error:", error.message || error);
  }
};