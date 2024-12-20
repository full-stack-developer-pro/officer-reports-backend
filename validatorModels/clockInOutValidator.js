const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.clockInSchema = Joi.object({
    userId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    clockInType: Joi.number().required(),
    timezone: Joi.string().required(),
    latitude: Joi.number().required(), 
    longitude: Joi.number().required(),
    deviceType: Joi.string().required(),
});

module.exports.clockOutSchema = Joi.object({
    userId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    clockOutType: Joi.number().required(),
    timezone: Joi.string().required(),
    latitude: Joi.number().required(), 
    longitude: Joi.number().required(),
});