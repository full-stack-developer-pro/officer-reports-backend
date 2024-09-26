const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.userAddSchema = Joi.object({
  userName: Joi.string().required(),
  password: Joi.string().required(),
  confirmPassword: Joi.string().required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  phoneNumber: Joi.string().optional(),
  emailAddress: Joi.string().email().optional(),
  websiteURL: Joi.string().uri().allow(null),
  clientId: Joi.string().required(),
  assignSiteIds: Joi.array().items(Joi.string().custom((value, helpers) => {
    if (!ObjectId.isValid(value)) {
        return helpers.error('any.invalid');
    }
    return value;
})).optional(),
  isSupervisor: Joi.boolean().allow(null),
  customerSourceId: Joi.number().allow(null),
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
  timeZoneId: Joi.number(),
  role: Joi.string().required()
});

module.exports.changePasswordSchema = Joi.object({
    newPassword: Joi.string().required(),
    confirmPassword: Joi.string().required()
  });