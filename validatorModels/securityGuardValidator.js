const Joi = require('joi');

const createSchema = Joi.object({
  firstName: Joi.string().required().messages({
    'string.empty': 'First name is required',
    'any.required': 'First name is required'
  }),
  lastName: Joi.string().required().messages({
    'string.empty': 'Last name is required',
    'any.required': 'Last name is required'
  }),
  dateOfBirth: Joi.date().optional().allow('', null),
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
  armedStatus: Joi.string().valid('armed', 'unarmed').default('unarmed'),
  licenseNumber: Joi.string().required().messages({
    'string.empty': 'License number is required',
    'any.required': 'License number is required'
  }),
  licenseExpiry: Joi.date().optional().allow('', null),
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
