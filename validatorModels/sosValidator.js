const Joi = require('joi');
const mongoose = require('mongoose');

module.exports.sosvalidator = Joi.object({
    adminId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("Invalid adminId");
        }
        return value;
    }).optional(),
    userId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("Invalid userId");
        }
        return value;
    }).required(),
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("Invalid clientSiteId");
        }
        return value;
    }).required(),
    latitude: Joi.number().required(),
    longitude: Joi.number().required(),
    timeZone: Joi.string().optional()
});


