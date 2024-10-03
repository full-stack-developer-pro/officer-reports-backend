const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.clockInOutSchema = Joi.object({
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
    inDate: Joi.string().optional(),
    outDate: Joi.string().optional(),
    inDateLocal: Joi.string().allow(null),
    outDateLocal: Joi.string().allow(null),
    isComplete: Joi.boolean().optional(),
    minutesBetween: Joi.number().optional(),
});