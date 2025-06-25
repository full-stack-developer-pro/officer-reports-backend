const Joi = require('joi');

module.exports.addToolSchema = Joi.object({
    toolName: Joi.string().optional(),
    planDuration: Joi.string().required(),
    expiryDate: Joi.date().required(),
    cost: Joi.number().optional(),
    name: Joi.string().optional(),
    email: Joi.string().optional(),
    phoneNo: Joi.string().optional(),
});

module.exports.updateToolSchema = Joi.object({
    toolName: Joi.string().optional(),
    planDuration: Joi.string().optional(),
    expiryDate: Joi.date().optional(),
    cost: Joi.number().optional(),
    name: Joi.string().optional(),
    email: Joi.string().optional(),
    phoneNo: Joi.string().optional(),
});