const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.clientAddSchema = Joi.object({
    adminId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    clientName: Joi.string().optional(),
    companyName: Joi.string().required(),
    isTemporary: Joi.boolean().optional(),
    emailAddress: Joi.string().email().allow(null),
    websiteURL: Joi.string().uri().allow(null),
    phoneNumber: Joi.string().optional(),
    address1: Joi.string().allow(null),
    address2: Joi.string().allow(null),
    city: Joi.string().allow(null),
    state: Joi.string().allow(null),
    country: Joi.string().allow(null),
    logoSmall: Joi.string().allow(null),
    logoMedium: Joi.string().allow(null),
    logoLarge: Joi.string().allow(null),
    logoOriginal: Joi.string().allow(null),
    postalCode: Joi.string().allow(null),
    isDeleted: Joi.boolean().default(false),
    deletedDate: Joi.date().iso().allow(null),
    isEnabled: Joi.boolean().default(true),
    emailIncidentsToUsers: Joi.boolean().required(),
    useCleryReport: Joi.boolean().default(false),
    isActive: Joi.boolean().optional(),
    startDateTime: Joi.date().allow(null).optional(),
});