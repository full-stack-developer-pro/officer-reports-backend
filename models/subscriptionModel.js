const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    subscriptionName: {
      type: String,
    },
    planDuration: {
      type: [String],
      default: ["Monthly", "Yearly", "Quaterly", "bi-weekly", "weekly", "semi-annual", "2-years"]
    },
    paymentMode: {
      type: String
    },
    startDate: {
      type: Date,
    },
    expiryDate: {
      type: Date,
    },
    cost: {
      type: Number,
    },
    name: {
      type: String,
    },
    email: {
      type: String,
    },
    phoneNo: {
      type: String,
    },
    subscriptionEmailId: {
      type: String,
    },
    password: {
      type: String,
    },
    accountNumber: {
      type: String,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
