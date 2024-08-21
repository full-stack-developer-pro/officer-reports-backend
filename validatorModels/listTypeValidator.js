const Joi = require('joi');

module.exports.listTypeSchema =  Joi.object({
    color: Joi.string().optional(),
    typeName: Joi.string().optional(),
    category: Joi.string().valid("Equipment", "Incident", "Maintenance", "Observation", "Parking_Violation", "Visitor_ID").required(),
});