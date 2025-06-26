const Joi = require('joi');

module.exports.addToolSchema = Joi.object({
    toolName: Joi.string().optional(),
    planDuration: Joi.string().required(),
    startDate: Joi.date().optional(),
    expiryDate: Joi.date().required(),
    cost: Joi.number().optional(),
    name: Joi.string().optional(),
    email: Joi.string().optional(),
    phoneNo: Joi.string().optional(),
    toolEmailId: Joi.string().optional(),
    password: Joi.string().optional(),
    accountNumber: Joi.string().optional()
});

module.exports.updateToolSchema = Joi.object({
    toolName: Joi.string().optional(),
    planDuration: Joi.string().optional(),
    startDate: Joi.date().optional(),
    expiryDate: Joi.date().optional(),
    cost: Joi.number().optional(),
    name: Joi.string().optional(),
    email: Joi.string().optional(),
    phoneNo: Joi.string().optional(),
    toolEmailId: Joi.string().optional(),
    password: Joi.string().optional(),
    accountNumber: Joi.string().optional()
});