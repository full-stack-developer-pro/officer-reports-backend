const Joi = require('joi');

module.exports.signUpSchema = Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    emailAddress: Joi.string().email().required(),
    phoneNumber: Joi.string().required(),
    company: Joi.string().required(),
    address1: Joi.string().required(),
    address2: Joi.string().optional(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    postalCode: Joi.string().required(),
    country: Joi.string().required(),
    numberOfEmployees: Joi.number().integer().required(),
    howDidYouFindUs: Joi.string().required(),
    userName: Joi.string().required(),
    password: Joi.string().min(6).required(),
    confirmPassword: Joi.string().valid(Joi.ref('password')).required(),
});

module.exports.loginSchema = Joi.object({
    userName: Joi.string().required(),
    password: Joi.string().min(6).required(),
});