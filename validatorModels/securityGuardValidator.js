const Joi = require('joi');

const createSchema = Joi.object({
  firstName: Joi.string().required().messages({
    'string.empty': 'First name is required',
    'any.required': 'First name is required'
  }),
  middleName: Joi.string().optional().allow(''),
  lastName: Joi.string().required().messages({
    'string.empty': 'Last name is required',
    'any.required': 'Last name is required'
  }),
  dateOfBirth: Joi.date().optional().allow('', null),
  ssn: Joi.string().optional().allow(''),
  photo: Joi.any().optional(),
  resume: Joi.any().optional(),

  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  }),
  phone: Joi.string().pattern(/^\d{10}$/).required().messages({
    'string.pattern.base': 'Phone must be a 10-digit number',
    'any.required': 'Phone number is required'
  }),
  address: Joi.string().optional().allow(''),
  city: Joi.string().optional().allow(''),
  state: Joi.string().optional().allow(''),
  zipCode: Joi.string().optional().allow(''),

  emergencyContact: Joi.string().optional().allow(''),
  emergencyPhone: Joi.string().optional().allow(''),
  emergencyContactRelationship: Joi.string().optional().allow(''),

  armedStatus: Joi.string().valid('armed', 'unarmed').default('unarmed'),
  licenseNumber: Joi.string().required().messages({
    'string.empty': 'License number is required',
    'any.required': 'License number is required'
  }),
  licenseExpiry: Joi.date().optional().allow('', null),
  licenseState: Joi.string().optional().allow(''),

  previousEmployment: Joi.alternatives().try(Joi.string(), Joi.array(), Joi.object()).optional(),
  previousSecurityClearance: Joi.string().optional().allow(''),

  militaryService: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
  militaryServed: Joi.any().optional(),
  militaryBranch: Joi.string().optional().allow(''),
  militaryRank: Joi.string().optional().allow(''),
  militaryStartDate: Joi.any().optional(),
  militaryEndDate: Joi.any().optional(),

  highSchoolDiploma: Joi.alternatives().try(Joi.boolean(), Joi.string()).optional(),
  collegeEducation: Joi.alternatives().try(Joi.string(), Joi.array()).optional(),
  securityTraining: Joi.alternatives().try(Joi.string(), Joi.array()).optional(),

  firearmsLicense: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
  hasFirearmsLicense: Joi.any().optional(),
  firearmsLicenseNumber: Joi.string().optional().allow(''),
  firearmsLicenseState: Joi.string().optional().allow(''),
  firearmsLicenseExpiry: Joi.any().optional(),

  firstAidCertification: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
  hasFirstAid: Joi.any().optional(),
  firstAidOrg: Joi.string().optional().allow(''),
  firstAidDate: Joi.any().optional(),
  firstAidExpiry: Joi.any().optional(),

  cprCertification: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
  hasCPR: Joi.any().optional(),
  cprOrg: Joi.string().optional().allow(''),
  cprDate: Joi.any().optional(),
  cprExpiry: Joi.any().optional(),

  hasCriminalHistory: Joi.alternatives().try(Joi.boolean(), Joi.string()).optional(),
  criminalHistoryDetails: Joi.string().optional().allow(''),
  fingerprintingCompleted: Joi.alternatives().try(Joi.boolean(), Joi.string()).optional(),
  backgroundCheckAuthorized: Joi.alternatives().try(Joi.boolean(), Joi.string()).optional(),

  physicalLimitations: Joi.string().optional().allow(''),
  mentalHealthDisclosure: Joi.string().optional().allow(''),
  substanceAbuseDisclosure: Joi.string().optional().allow(''),

  availability: Joi.alternatives().try(Joi.string(), Joi.object()).optional(),
  hoursPerWeek: Joi.any().optional(),
  availableStartDate: Joi.any().optional(),

  references: Joi.alternatives().try(Joi.string(), Joi.array()).optional(),
  followUpBy: Joi.string().optional().allow(''),
  followUpType: Joi.string().valid('call', 'email', 'others').optional(),
  followUpStatus: Joi.string().valid('followUpNeeded', 'followUpAdded').default('followUpNeeded'),
  reminderTime: Joi.string().optional().allow(null),
  reminderDuration: Joi.string().valid('once', 'everyday', 'once_a_week', 'twice_a_week', 'once_a_month', 'twice_a_month', 'none').optional().default('none'),
  reminderComment: Joi.string().optional().allow(''),
  reminderStatus: Joi.boolean().valid(true, false).default(true),
  lastReminderSentAt: Joi.date().optional().allow(null)
});

const updateSchema = Joi.object({
  firstName: Joi.string().optional(),
  lastName: Joi.string().optional(),
  dateOfBirth: Joi.date().optional().allow('', null),
  email: Joi.string().email().optional(),
  phone: Joi.string().pattern(/^\d{10}$/).optional().messages({
    'string.pattern.base': 'Phone must be a 10-digit number'
  }),
  address: Joi.string().optional().allow(''),
  city: Joi.string().optional().allow(''),
  state: Joi.string().optional().allow(''),
  zipCode: Joi.string().optional().allow(''),
  emergencyContact: Joi.string().optional().allow(''),
  emergencyPhone: Joi.string().optional().allow(''),
  armedStatus: Joi.string().valid('armed', 'unarmed').optional(),
  licenseNumber: Joi.string().optional(),
  licenseExpiry: Joi.date().optional().allow('', null),
  followUpBy: Joi.string().optional().allow(''),
  followUpType: Joi.string().valid('call', 'email', 'others').optional(),
  followUpStatus: Joi.string().valid('followUpNeeded', 'followUpAdded').default('followUpNeeded'),
  reminderTime: Joi.string().optional().allow(null),
  reminderDuration: Joi.string().valid('once', 'everyday', 'once_a_week', 'twice_a_week', 'once_a_month', 'twice_a_month', 'none').optional().default('none'),
  reminderComment: Joi.string().optional().allow(''),
  reminderStatus: Joi.boolean().valid(true, false).default(true),
});

const statusSchema = Joi.object({
  status: Joi.string().valid('pending', 'approved', 'rejected').required().messages({
    'any.only': 'Status must be pending, approved, or rejected',
    'any.required': 'Status is required'
  }),
  statusNote: Joi.string().optional().allow(''),
});

module.exports = {
  createSchema,
  updateSchema,
  statusSchema
};
