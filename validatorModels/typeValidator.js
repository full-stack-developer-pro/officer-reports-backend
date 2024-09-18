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
    listName: Joi.string().required(),
    isDefault: Joi.boolean().optional(),
    category: Joi.string().valid("Equipment", "Incident", "Maintenance", "Observation", "Parking_Violation", "Visitor_ID").required(),
    
});