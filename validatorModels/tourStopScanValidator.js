const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.checkInScanSchema = Joi.object({
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    tourStopId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    latitude: Joi.number().required(),
    longitude: Joi.number().required(),
    locationAccuracy: Joi.number().optional(),
    timeZone: Joi.string().optional()
});