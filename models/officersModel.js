const mongoose = require('mongoose');

const officersSchema = new mongoose.Schema({
  userName: { type: String, required: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  companyName: { type: String, default: null },
  address1: { type: String, required: true },
  address2: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  postalCode: { type: String, required: true },
  country: { type: String,},
  phoneNumber: { type: String, required: true },
  pushoverKey: { type: String, required: true },
  emailAddress: { type: String, required: true },
  websiteURL: { type: String, default: null },
  clientId: { type: mongoose.Schema.ObjectId, ref: "Client", required: true },
  assignSiteIds: [{ type: mongoose.Schema.ObjectId, ref: "Site", required: true }],
  isSupervisor: { type: Boolean, required: true },
  customerSourceId: { type: Number, required: true },
  payrollEmployeeNumber: { type: String, default: null },
  overtimePaidWeekly: { type: Boolean, default: false },
  overtimePaidDaily: { type: Boolean, default: false },
  overtime2PaidDaily: { type: Boolean, default: false },
  apply7ConsecDayRule: { type: Boolean, default: false },
  overtimeWeeklyAfterHrs: { type: Number, default: null },
  overtimeDailyAfterHrs: { type: Number, default: null },
  overtime2DailyAfterHrs: { type: Number, default: null },
  payRate: { type: Number, default: null },
  payRateOvertime: { type: Number, default: null },
  payRateOvertime2: { type: Number, default: null },
  timeZoneId: { type: Number },
  role: { type: String, enum: ['officer'], default: 'officer' },
  
}, { timestamps: true });

const Officer = mongoose.model('Officer', officersSchema);

module.exports = Officer;
