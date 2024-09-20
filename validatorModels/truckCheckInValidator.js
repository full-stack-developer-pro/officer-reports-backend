const Joi = require('joi');
const mongoose = require('mongoose');

module.exports.truckCheckInSchema = Joi.object({
    clientId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.message('Invalid clientId');
        }
        return value;
    }).required(),
    
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.message('Invalid clientSiteId');
        }
        return value;
    }).required(),
    company: Joi.string().required(),
    customerName: Joi.string().optional(),
    deletedDate: Joi.string().allow(null).optional(),
    dockBayNumber: Joi.string().optional(),
    inDate: Joi.string().optional(),
    inDriver: Joi.string().required(),
    inNotes: Joi.string().optional(),
    inSealNumber: Joi.string().optional(),
    inTrailerNumber: Joi.string().optional(),
    userId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.message('Invalid userId');
        }
        return value;
    }).required(),
    isDeleted: Joi.boolean().default(false).optional(),
    isOut: Joi.boolean().default(false).optional(),
    LPNumber: Joi.string().optional(),
    logoMedium: Joi.string().optional(),
    logoSmall: Joi.string().optional(),
    outDate: Joi.string().allow(null).optional(),
    outDriver: Joi.string().allow(null).optional(),
    outNotes: Joi.string().allow(null).optional(),
    outOfficerFullName: Joi.string().allow(null).optional(),
    outSealNumber: Joi.string().allow(null).optional(),
    outTrailerNumber: Joi.string().allow(null).optional(),
    outUserId: Joi.string().allow(null).optional(),
    siteName: Joi.string().optional(),
    timeZoneDisplayName: Joi.string().optional(),
    timeZoneId: Joi.number().optional(),
    timeZoneName: Joi.string().optional(),
    tractorNumber: Joi.string().required(),
    VIN: Joi.string().optional(),
    attachments: Joi.array().optional()
});
