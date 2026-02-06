const mongoose = require('mongoose');

const securityGuardSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  dateOfBirth: { type: Date },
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

  armedStatus: {
    type: String,
    enum: ['armed', 'unarmed'],
    default: 'unarmed'
  },
  licenseNumber: { type: String, required: true },
  licenseExpiry: { type: Date },

  guardCardDocument: { type: String, default: null },
  guardCardDocumentPublicId: { type: String, default: null },
  driverLicenseDocument: { type: String, default: null },
  driverLicenseDocumentPublicId: { type: String, default: null },

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  statusNote: { type: String },
  reviewedBy: { type: mongoose.Schema.ObjectId, ref: 'Officer' },
  reviewedAt: { type: Date },

  adminId: { type: mongoose.Schema.ObjectId, ref: 'Officer' },

}, { timestamps: true });

securityGuardSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('SecurityGuard', securityGuardSchema);
