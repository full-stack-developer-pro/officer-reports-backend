const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.scheduleAddSchema = Joi.object({
        siteId:  Joi.string().custom((value, helpers) => {
            if (!ObjectId.isValid(value)) {
                return helpers.error('any.invalid');
            }
            return value;
        }).required(),

        officerId: Joi.string().custom((value, helpers) => {
            if (!ObjectId.isValid(value)) {
                return helpers.error('any.invalid');
            }
            return value;
        }).required(),
        from: Joi.string().required(),
        to: Joi.string().required(),
        timezone: Joi.string().required(),
        body: Joi.string().required(),
    });
