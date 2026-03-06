const mongoose = require("mongoose");

const insuranceSchema = new mongoose.Schema(
  {
    insuranceName: {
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
    insuranceEmailId: {
      type: String,
    },
    accountNumber: {
      type: String,
    },
  },
  { timestamps: true },
);

const Insurance = mongoose.model("Insurance", insuranceSchema);

module.exports = Insurance;
