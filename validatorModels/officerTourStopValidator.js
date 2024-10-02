const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.stopTourSchema = Joi.object({
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    tourStopName: Joi.string().optional(),
    officerMessage: Joi.string().optional(),
    placementInstructions: Joi.string().optional(),
    typeName: Joi.string().optional(),
    qrCode: Joi.string().optional(),
});
