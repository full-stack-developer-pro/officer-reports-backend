const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.addMaintenanceReportSchema = Joi.object({
    clientSiteId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    userId: Joi.string().custom((value, helpers) => {
        if (!ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }).required(),
    afterTypeChange: Joi.boolean().optional(),
    details: Joi.string().required(),
    maintenanceTypeId: Joi.string().required(),
    emailClient:  Joi.boolean().required(),
    notification:  Joi.string().optional(),
    typeIfOther:  Joi.string().optional(),
    userId:  Joi.string().required(),
    attachments: Joi.array().items(Joi.string()).optional(),
});