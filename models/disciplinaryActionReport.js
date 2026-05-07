const mongoose = require("mongoose");

const disciplinaryActionSchema = new mongoose.Schema(
  {
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Officer",
    },
    siteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
    },
    employeeName: {
      type: String,
    },
    position: {
      type: String,
    },
    hireDate: {
      type: Date,
    },
    incidentDate: {
      type: Date,
    },
    reportDate: {
      type: Date,
    },
    supervisorName: {
      type: String,
    },
    violations: [
      {
        type: String,
      },
    ],
    otherViolation: {
      type: String,
    },
    offenseLevel: [
      {
        type: String,
      },
    ],
    disciplinaryAction: {
      actions: [
        {
          type: String,
        },
      ],
      suspensionDays: {
        type: Number,
        default: 0,
      },
    },
    description: {
      type: String,
    },
    employeeSignature: {
      name: String,
      date: Date,
    },
    supervisorSignature: {
      name: String,
      date: Date,
    },
    witnessSignature: {
      name: String,
      date: Date,
    },
    emailNotified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const DisciplinaryAction = mongoose.model(
  "DisciplinaryAction",
  disciplinaryActionSchema
);

module.exports = DisciplinaryAction;
