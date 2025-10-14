const Joi = require('joi');
const mongoose = require('mongoose');

module.exports.timeSheetValidation = Joi.object({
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
    startDateTime: Joi.string().required(),
    endDateTime: Joi.string().required(),
    totalHours: Joi.number().required(),
});

module.exports.timeSheetStatusUpdate = Joi.object({
    startDate: Joi.string().required(),
    endDate: Joi.string().required(),
    status: Joi.string().valid("Approved", "Rejected").required(),
    userId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("any.invalid");
        }
        return value;
    }).required()
});