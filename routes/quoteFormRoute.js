const Controller = require("../controllers/quoteFormController");
const express = require("express");
const app = express();
const checkUserAuth = require("../middleware/auth").checkUserAuth;

app.post("/submit", Controller.createQuoteForm);
app.get("/getAll", checkUserAuth, Controller.getAllQuoteForms);
app.get("/get/:id", checkUserAuth, Controller.getQuoteFormById);
app.get("/filter", checkUserAuth, Controller.filterQuoteForms);
app.put("/update/:id", checkUserAuth, Controller.updateQuoteForm);
app.delete("/delete/:id", checkUserAuth, Controller.deleteQuoteForm);

module.exports = (app);