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
    outLatitude: Joi.number().required(), 
    outLongitude: Joi.number().required(),
    sessionToken: Joi.string().required(),
});

module.exports.clockAddSchema = Joi.object({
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
    inDateLocal: Joi.string().required(),
    outDateLocal: Joi.string().optional(),
    day: Joi.string().required(), 
    comment: Joi.string().optional(),
    clockInType:  Joi.number().optional(), 
    clockOutType:  Joi.number().optional(),
    post: Joi.string().optional(),
});

module.exports.officersAttendanceFilter = Joi.object({
    startDate: Joi.date()
        .required()
        .messages({
            "any.required": "Start date is required.",
            "date.base": "Start date must be a valid date.",
        }),
    endDate: Joi.date()
        .required()
        .messages({
            "any.required": "End date is required.",
            "date.base": "End date must be a valid date.",
        }),
    userIds: Joi.array()
        .items(Joi.string().regex(/^[0-9a-fA-F]{24}$/).message("Each userId must be a valid ObjectId."))
        .optional()
        .messages({
            "array.base": "UserIds must be an array.",
        }),
});
