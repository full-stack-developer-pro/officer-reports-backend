const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.typeAddSchema = Joi.object({
    color: Joi.string().optional(),
    typeName: Joi.string().optional(),
    category: Joi.string().valid("Equipment", "Incident", "Maintenance", "Observation", "Parking_Violation", "Visitor_ID").required(),
    adminId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
});


module.exports.listTypeSchema = Joi.object({
    adminId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    typeId: Joi.array().items(Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid', { message: 'Invalid typeId, must be a valid ObjectId' });
        }
        return value;
    })).required().messages({
        'array.base': 'typeId must be an array of ObjectId strings',
    })
});