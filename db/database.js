const mongoose = require("mongoose");
require('dotenv').config();
const path = require('path');
//const url=  process.env.MONGO_URL;
const certPath = path.resolve(__dirname, '../rds-combined-ca-bundle.pem');

const dbUser = process.env.DB_USER;
const dbPass = process.env.DB_PASS;
const dbHost = process.env.DB_HOST;
const dbName = process.env.DB_NAME;

const url = `mongodb://${dbUser}:${dbPass}@${dbHost}:27017/${dbName}?tls=true&tlsCAFile=${encodeURIComponent(certPath)}&retryWrites=false`;

module.exports.connectdb = async (req, res) => {
    try {
        await mongoose.connect(url, {
            ssl: true,
            // sslValidate: true,
            // sslCA: cert,
        });
        console.log("Database Connected Successfully!");
    } catch (error) {
        console.log(error);
        console.log("Something Went Wrong!");
    }
}

// module.exports.connectdb=async(req,res)=>{
//     try {
//         await mongoose.connect(url);
//         console.log("Database Connected Successfully!");
//     } catch (error) {
//         console.log(error);
//         console.log("Something Went Wrong!");
//     }
// }