const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.commentSchema = Joi.object({
    adminId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    relatedSection: Joi.string().required(),
    comment: Joi.string().required(),
    type: Joi.number()
    .required()
    .valid(0, 1, 2, 3, 4) 
    .messages({
        "number.base": "Type should be a number (0 for daily-report, 1 for incident-report, 2 for Maintenance, 3 for Parking-Violation, 4 for Temperature-Log).",
        "any.only": "Type must be either 0 (daily-report)  or 1 (incident-report) or 2 (Maintenance) or 3 (Parking-Violation) or 4 (Temperature-Log).",
    }),
});

  