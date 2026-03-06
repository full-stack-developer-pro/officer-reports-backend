const mongoose = require("mongoose");

const licenseSchema = new mongoose.Schema(
  {
    licenseName: {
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
    licenseEmailId: {
      type: String,
    },
    accountNumber: {
      type: String,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("License", licenseSchema);
