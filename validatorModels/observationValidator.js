const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.addObservationSchema = Joi.object({
    observationTypeId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    comments: Joi.string().required(),
    observationDate: Joi.date().optional(),
    observationDateDisplay: Joi.date().optional(),
    afterTypeChange: Joi.boolean().optional(),
});
