const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');
const mongoose = require('mongoose');

module.exports.officerAddValidation = Joi.object({
  userName: Joi.string().allow('', null),
  password: Joi.string().allow('', null),
  firstName: Joi.string().allow('', null),
  lastName: Joi.string().allow('', null),
  companyName: Joi.string().allow('', null),
  address1: Joi.string().allow('', null),
  address2: Joi.string().allow('', null),
  city: Joi.string().allow('', null),
  state: Joi.string().allow('', null),
  postalCode: Joi.string().allow('', null),
  country: Joi.string().allow('', null),
  employeeNumber: Joi.string().allow('', null),
  phoneNumber: Joi.string().allow('', null),
  documentDetails: Joi.array().items(
    Joi.object({
      documentName: Joi.string().allow('', null),
      documentNumber: Joi.string().allow('', null),
      documentFile: Joi.object().allow(null),
      startDate: Joi.date().allow(null),
      expiryDate: Joi.date().allow(null),
    })
  ).optional(),
  pushoverKey: Joi.string().allow('', null),
  emailAddress: Joi.string().email().allow('', null),
  websiteURL: Joi.string().uri().allow('', null),
  clientId: Joi.string().custom((value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return helpers.error('any.invalid');
    }
    return value;
  }).allow(null),
  adminId: Joi.string().custom((value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return helpers.error('any.invalid');
    }
    return value;
  }).allow(null),

  assignSiteIds: Joi.array().items(Joi.string().custom((value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return helpers.error('any.invalid');
    }
    return value;
  })).optional(),
  isSupervisor: Joi.boolean(),
  customerSourceId: Joi.number().allow(null),
  payrollEmployeeNumber: Joi.string().allow('', null),
  overtimePaidWeekly: Joi.boolean(),
  overtimePaidDaily: Joi.boolean(),
  overtime2PaidDaily: Joi.boolean(),
  apply7ConsecDayRule: Joi.boolean(),
  overtimeWeeklyAfterHrs: Joi.number().allow(null),
  overtimeDailyAfterHrs: Joi.number().allow(null),
  overtime2DailyAfterHrs: Joi.number().allow(null),
  payRate: Joi.number().allow(null),
  payRateOvertime: Joi.number().allow(null),
  payRateOvertime2: Joi.number().allow(null),
  timeZoneId: Joi.string().allow('', null),
  resetPasswordToken: Joi.string().allow('', null),
  resetPasswordExpires: Joi.date().allow(null),
  companyLogo: Joi.object().allow(null),
  firstDayOfWeek: Joi.number().allow(null),
  role: Joi.string().valid('officer', 'clientUser', 'siteUser', 'CCR', 'admin').default('officer'),
});


module.exports.loginSchema = Joi.object({
    userName: Joi.string().required(),
    password: Joi.string().required(),
});