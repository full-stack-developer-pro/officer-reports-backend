const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.siteAssignmentSchema = Joi.object({
    adminId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    typeListId : Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    siteIds: Joi.array().items(Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    })).required(),
    category: Joi.string().valid("Equipment", "Incident", "Maintenance", "Observation", "Parking_Violation", "Visitor_ID").required(),
});