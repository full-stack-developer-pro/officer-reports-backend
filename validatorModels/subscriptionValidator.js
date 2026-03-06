const Joi = require("joi");

module.exports.addSubscriptionSchema = Joi.object({
  subscriptionName: Joi.string().optional(),
  planDuration: Joi.array().required(),
  startDate: Joi.date().optional(),
  expiryDate: Joi.date().optional(),
  cost: Joi.number().optional(),
  name: Joi.string().optional(),
  email: Joi.string().optional(),
  phoneNo: Joi.string().optional(),
  subscriptionEmailId: Joi.string().optional(),
  password: Joi.string().optional(),
  accountNumber: Joi.string().optional(),
  paymentMode: Joi.string().optional(),
});

module.exports.updateSubscriptionSchema = Joi.object({
  subscriptionName: Joi.string().optional(),
  planDuration: Joi.array().optional(),
  startDate: Joi.date().optional(),
  expiryDate: Joi.date().optional(),
  cost: Joi.number().optional(),
  name: Joi.string().optional(),
  email: Joi.string().optional(),
  phoneNo: Joi.string().optional(),
  subscriptionEmailId: Joi.string().optional(),
  password: Joi.string().optional(),
  accountNumber: Joi.string().optional(),
  paymentMode: Joi.string().optional(),
});
