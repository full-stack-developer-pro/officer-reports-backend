const Joi = require('joi');

module.exports.officerAddSchema = Joi.object({
  userName: Joi.string().required(),
  password: Joi.string().required(),
  confirmPassword: Joi.string().required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  companyName: Joi.string().required(),
  address1: Joi.string().required(),
  address2: Joi.string().required(),
  city: Joi.string().required(),
  state: Joi.string().required(),
  postalCode: Joi.string().required(),
  country: Joi.string().required(),
  phoneNumber: Joi.string().required(),
  pushoverKey: Joi.string().required(),
  emailAddress: Joi.string().email().required(),
  websiteURL: Joi.string().uri().allow(null),
  clientId: Joi.string().required(),
  clientSiteId: Joi.number().required(),
  isSupervisor: Joi.boolean().required(),
  customerSourceId: Joi.number().required(),
  payrollEmployeeNumber: Joi.string().allow(null),
  overtimePaidWeekly: Joi.boolean().default(false),
  overtimePaidDaily: Joi.boolean().default(false),
  overtime2PaidDaily: Joi.boolean().default(false),
  apply7ConsecDayRule: Joi.boolean().default(false),
  overtimeWeeklyAfterHrs: Joi.number().allow(null),
  overtimeDailyAfterHrs: Joi.number().allow(null),
  overtime2DailyAfterHrs: Joi.number().allow(null),
  payRate: Joi.number().allow(null),
  payRateOvertime: Joi.number().allow(null),
  payRateOvertime2: Joi.number().allow(null),
  timeZoneId: Joi.number()
});

module.exports.loginSchema = Joi.object({
    userName: Joi.string().required(),
    password: Joi.string().required(),
});