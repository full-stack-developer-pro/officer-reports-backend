const Joi = require("joi");

module.exports.addLicenseSchema = Joi.object({
  licenseName: Joi.string().optional(),
  planDuration: Joi.array().required(),
  startDate: Joi.date().optional(),
  expiryDate: Joi.date().optional(),
  cost: Joi.number().optional(),
  name: Joi.string().optional(),
  email: Joi.string().optional(),
  phoneNo: Joi.string().optional(),
  licenseEmailId: Joi.string().optional(),
  accountNumber: Joi.string().optional(),
  paymentMode: Joi.string().optional(),
});

module.exports.updateLicenseSchema = Joi.object({
  licenseName: Joi.string().optional(),
  planDuration: Joi.array().optional(),
  startDate: Joi.date().optional(),
  expiryDate: Joi.date().optional(),
  cost: Joi.number().optional(),
  name: Joi.string().optional(),
  email: Joi.string().optional(),
  phoneNo: Joi.string().optional(),
  licenseEmailId: Joi.string().optional(),
  accountNumber: Joi.string().optional(),
  paymentMode: Joi.string().optional(),
});
