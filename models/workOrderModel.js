const mongoose = require("mongoose");

const workOrderSchema = new mongoose.Schema(
  {
    serialNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    jobNumber: {
      type: String,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
    },
    providerCompanyName: {
      type: String,
    },
    providerContactPhone: {
      type: String,
    },
    providerPayRate: {
      type: String,
    },
    providerContactName: {
      type: String,
    },
    providerContactEmail: {
      type: String,
    },
    providerAdditionalComments: {
      type: String,
    },
    clientCustomer: {
      type: String,
    },
    clientRequestNumber: {
      type: String,
    },
    clientAddress: {
      type: String,
    },
    clientCityStateZip: {
      type: String,
    },
    clientStoreLocationNumber: {
      type: String,
    },
    clientAdditionalComments: {
      type: String,
    },
    serviceStartDate: {
      type: String,
    },
    serviceEndDate: {
      type: String,
    },
    serviceType: {
      type: String,
    },
    servicePostLocation: {
      type: String,
    },
    serviceReason: {
      type: String,
    },
    servicePatrolVehicle: {
      type: String,
    },
    serviceNoOfficers: {
      type: String,
    },
    serviceUniform: {
      type: String,
    },
    serviceArmedUnarmed: {
      type: String,
    },
    serviceAdditionalComments: {
      type: String,
    },
    hoursMonday: {
      type: String,
    },
    hoursTuesday: {
      type: String,
    },
    hoursWednesday: {
      type: String,
    },
    hoursThursday: {
      type: String,
    },
    hoursFriday: {
      type: String,
    },
    hoursSaturday: {
      type: String,
    },
    hoursSunday: {
      type: String,
    },
    hoursAdditionalComments: {
      type: String,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("WorkOrder", workOrderSchema);
