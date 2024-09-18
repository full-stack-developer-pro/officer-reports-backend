const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.addDailyActivityReportSchema = Joi.object({
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    userId : Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    observations: Joi.array().items(Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    })).optional(),
    additionalNotes: Joi.string().optional(),
    postItemsReceived: Joi.string().required(),
    postShift: Joi.string().required(),
    relievingOfficerFirstName:  Joi.string().required(),
    relievingOfficerLastName:  Joi.string().required(),
    specialInstructions:  Joi.string().optional(),
    attachments: Joi.array().items(Joi.string()).optional(),
});
