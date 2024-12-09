const Joi = require('joi');
const mongoose = require('mongoose');

module.exports.trainingSchema = Joi.object({
    adminId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error("Invalid adminId");
        }
        return value;
    }).optional(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    company: Joi.string().required(),
    phoneNo: Joi.string().required(),
    country: Joi.string().required(),
    province: Joi.string().required(),
});


