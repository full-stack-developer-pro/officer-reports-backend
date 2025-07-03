const Joi = require('joi');
const mongoose = require('mongoose');

module.exports.timeSheetValidationSchema = Joi.object({
    userId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("any.invalid");
        }
        return value;
    }).required(),
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("any.invalid");
        }
        return value;
    }).required(),
    comment: Joi.string().allow(null, ''),
    timeDetails: Joi.array().items(
        Joi.object({
            startDateTime: Joi.string().required(),
            endDateTime: Joi.string().required()
        })
    ).min(1).required(),
});

