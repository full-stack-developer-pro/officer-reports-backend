const Joi = require("joi");

module.exports.addInsuranceSchema = Joi.object({
  insuranceName: Joi.string().optional(),
  planDuration: Joi.array().optional(),
  startDate: Joi.date().optional(),
  expiryDate: Joi.date().optional(),
  cost: Joi.number().optional(),
  name: Joi.string().optional(),
  email: Joi.string().optional(),
  phoneNo: Joi.string().optional(),
  insuranceEmailId: Joi.string().optional(),
  accountNumber: Joi.string().optional(),
  paymentMode: Joi.string().optional(),
});

module.exports.updateInsuranceSchema = Joi.object({
  insuranceName: Joi.string().optional(),
  planDuration: Joi.array().optional(),
  startDate: Joi.date().optional(),
  expiryDate: Joi.date().optional(),
  cost: Joi.number().optional(),
  name: Joi.string().optional(),
  email: Joi.string().optional(),
  phoneNo: Joi.string().optional(),
  insuranceEmailId: Joi.string().optional(),
  accountNumber: Joi.string().optional(),
  paymentMode: Joi.string().optional(),
});
