const mongoose = require('mongoose');

const securityGuardSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  middleName: { type: String },
  lastName: { type: String, required: true },
  dateOfBirth: { type: Date },
  ssn: { type: String },
  photo: { type: String, default: null },
  photoPublicId: { type: String, default: null },

  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String },
  city: { type: String },
  state: { type: String },
  zipCode: { type: String },

  emergencyContact: { type: String },
  emergencyPhone: { type: String },
  emergencyContactRelationship: { type: String },

  previousEmployment: [{
    jobTitle: { type: String },
    companyName: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    reasonForLeaving: { type: String }
  }],
  previousSecurityClearance: { type: String },
  militaryService: {
    served: { type: Boolean, default: false },
    branch: { type: String },
    rank: { type: String },
    startDate: { type: Date },
    endDate: { type: Date }
  },

  highSchoolDiploma: { type: Boolean, default: false },
  collegeEducation: [{
    institution: { type: String },
    degree: { type: String },
    graduationYear: { type: Number }
  }],
  securityTraining: [{
    trainingName: { type: String },
    organization: { type: String },
    completionDate: { type: Date }
  }],

  armedStatus: {
    type: String,
    enum: ['armed', 'unarmed'],
    default: 'unarmed'
  },
  licenseNumber: { type: String, required: true },
  licenseExpiry: { type: Date },
  licenseState: { type: String },

  guardCardDocument: { type: String, default: null },
  guardCardDocumentPublicId: { type: String, default: null },
  driverLicenseDocument: { type: String, default: null },
  driverLicenseDocumentPublicId: { type: String, default: null },
  resume: { type: String, default: null },
  resumePublicId: { type: String, default: null },

  firearmsLicense: {
    hasLicense: { type: Boolean, default: false },
    licenseNumber: { type: String },
    state: { type: String },
    expiryDate: { type: Date }
  },
  firstAidCertification: {
    hasCertification: { type: Boolean, default: false },
    organization: { type: String },
    certificationDate: { type: Date },
    expiryDate: { type: Date }
  },
  cprCertification: {
    hasCertification: { type: Boolean, default: false },
    organization: { type: String },
    certificationDate: { type: Date },
    expiryDate: { type: Date }
  },

  hasCriminalHistory: { type: Boolean, default: false },
  criminalHistoryDetails: { type: String },
  fingerprintingCompleted: { type: Boolean, default: false },
  backgroundCheckAuthorized: { type: Boolean, default: false },

  physicalLimitations: { type: String },
  mentalHealthDisclosure: { type: String },
  substanceAbuseDisclosure: { type: String },
  availability: {
    hoursPerWeek: { type: Number },
    preferredShifts: [{ type: String }],
    availableDays: [{ type: String }],
    startDate: { type: Date }
  },

  references: [{
    name: { type: String },
    title: { type: String },
    company: { type: String },
    phone: { type: String },
    email: { type: String },
    relationship: { type: String }
  }],

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  statusNote: { type: String },
  reviewedBy: { type: mongoose.Schema.ObjectId, ref: 'Officer' },
  reviewedAt: { type: Date },
  adminId: { type: mongoose.Schema.ObjectId, ref: 'Officer' },

  followUpBy: {
    type: mongoose.Schema.ObjectId,
    ref: "FollowUpNames",
  },
  notes: {
    type: String,
  },
  followUpType: {
    type: String,
    enum: ["call", "email", "others"],
  },
  followUpOthersText: {
    type: String,
  },
  followUpStatus: {
    type: String,
    enum: ["followUpNeeded", "followUpAdded"],
    default: "followUpNeeded",
  },
  reminderTime: {
    type: String,
    default: null
  },
  reminderDuration: {
    type: String,
    enum: ["once", "everyday", "once_a_week", "twice_a_week", "once_a_month", "twice_a_month", "none"],
    default: "none"
  },
  reminderComment: {
    type: String,
  },
  reminderStatus: {
    type: Boolean,
    default: true
  },
  lastReminderSentAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

securityGuardSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('SecurityGuard', securityGuardSchema);
