const mongoose = require('mongoose');

const officersSchema = new mongoose.Schema({
  userName: { type: String },
  password: { type: String },
  firstName: { type: String },
  lastName: { type: String },
  companyName: { type: String, default: null },
  address1: { type: String },
  address2: { type: String },
  city: { type: String },
  state: { type: String },
  postalCode: { type: String },
  country: { type: String, },
  employeeNumber: { type: String },
  phoneNumber: { type: String },
  profileImage: { type: Object },
  documentDetails: [{
    documentName: { type: String },
    documentNumber: { type: String, default: null },
    documentFile: { type: Object },
    startDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
  }],
  officerSign: {
    type: String,
    default: ""
  },
  isHandbookSigned: {
    type: Boolean,
    default: false
  },
  officerSignDate: {
    type: String,
    default: ""
  },
  notes: {
    type: String,
  },
  handbook: { type: Object, default: null },
  i9: { type: Object, default: null },
  w4: { type: Object, default: null },
  employeeRecord: { type: Object, default: null },
  hireDate: { type: Date },
  isActive: { type: Boolean, default: true },
  pushoverKey: { type: String },
  emailAddress: { type: String },
  websiteURL: { type: String, default: null },
  clientId: { type: mongoose.Schema.ObjectId, ref: "Client" },
  adminId: { type: mongoose.Schema.ObjectId, ref: "Officer" },
  assignSiteIds: [{ type: mongoose.Schema.ObjectId, ref: "Site" }],
  isSupervisor: { type: Boolean, default: false },
  customerSourceId: { type: Number },
  payrollEmployeeNumber: { type: String },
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
  timeZoneId: { type: String },
  resetPasswordOTP: String,
  resetPasswordOTPExpires: Date,
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  companyLogo: { type: Object, default: null },
  firstDayOfWeek: { type: Number, default: null },
  role: { type: String, enum: ['officer', 'clientUser', 'siteUser', 'CCR', 'admin'], default: 'officer' },

}, { timestamps: true });

const Officer = mongoose.model('Officer', officersSchema);

module.exports = Officer;