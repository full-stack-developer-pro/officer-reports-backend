const Joi = require('joi');
const { Types: { ObjectId } } = require('mongoose');

module.exports.addParkingReportSchema = Joi.object({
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
    attachments: Joi.array().items(Joi.string()).optional(),
    afterTypeChange: Joi.boolean().optional(),
    detail: Joi.string().required(),
    fine: Joi.string().optional(),
    licensePlateNumber:  Joi.string().required(),
    location:  Joi.string().required(),
    parkingViolationTypeId:  Joi.string().optional(),
    typeIfOther:  Joi.string().required(),
    vehicleMake:  Joi.string().required(),
    vehicleColor:  Joi.string().optional(),
    vehicleModel:  Joi.string().optional(),
    vehicleTowed:  Joi.boolean().required(),
    vin:  Joi.string().optional(),
    violationNumber:  Joi.string().optional(),
    violatorFirstName:  Joi.string().optional(),
    violatorLastName:  Joi.string().optional(),
});