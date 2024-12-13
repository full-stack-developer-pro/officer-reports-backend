const Joi = require('joi');

module.exports.loginSchema = Joi.object({
    userName: Joi.string().required(),
    password: Joi.string().required(),
});

module.exports.companyInfoSchema = Joi.object({
    companyName: Joi.string().optional(),
    address1: Joi.string().optional(),
    address2: Joi.string().optional(),
    city: Joi.string().optional(),
    state: Joi.string().optional(),
    postalCode: Joi.string().optional(),
    country: Joi.string().optional(),
    firstDayOfWeek: Joi.number().optional(),
    companyLogo: Joi.object().optional()
});