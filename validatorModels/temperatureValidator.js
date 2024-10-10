const Joi = require('joi');
const mongoose = require('mongoose');

module.exports.temperatureSchema = Joi.object({
    postShift: Joi.string().optional(),
    equipmentTypeId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("Invalid equipmentTypeId");
        }
        return value;
    }).required(),
    equipmentTypeName: Joi.string().optional(),
    equipmentId: Joi.string().required(),
    clientId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("Invalid clientId");
        }
        return value;
    }).optional(),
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
    temperature: Joi.number().required(),
    typeIfOther: Joi.string().optional(),
    userName: Joi.string().optional(),
    isDeleted: Joi.boolean().optional(),
    deletedDate: Joi.string().allow(null).optional(),
    officerFullName: Joi.string().optional(),
    siteName: Joi.string().optional(),
    clientName: Joi.string().optional(),                                                                                                                                                                                                        
    timeZoneId: Joi.string().optional(),
    timeZoneName: Joi.string().optional(),
    timeZoneDisplayName: Joi.string().optional(),
    logoSmall: Joi.string().optional(),
    logoMedium: Joi.string().optional(),
    browserLanguage: Joi.string().optional(),
    siteHIPAACompliance: Joi.number().optional(),
    fuelLevel: Joi.string().optional(),
    humidity: Joi.number().optional(),
    CO2Level: Joi.string().optional(),
    afterTypeChange: Joi.string().optional(),
    isRead: Joi.boolean().optional(),
});


