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
    inDate: Joi.date().optional(),
    outDate: Joi.date().optional(),
    inDateLocal: Joi.date().allow(null),
    outDateLocal: Joi.date().allow(null),
    isComplete: Joi.boolean().optional(),
    minutesBetween: Joi.number().optional(),
});