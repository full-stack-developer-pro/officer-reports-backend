const Joi = require('joi');

module.exports.categoryValidationSchema = Joi.object({
    adminId: Joi.string()
        .optional()
        .pattern(/^[0-9a-fA-F]{24}$/)
        .messages({
            "string.pattern.base": "Invalid adminId format.",
        }),
    categoryName: Joi.string()
        .required()
        .min(3)
        .max(50)
        .messages({
            "string.base": "Category name should be a string.",
            "string.empty": "Category name is required.",
            "string.min": "Category name should have at least 3 characters.",
            "string.max": "Category name should have at most 50 characters.",
        }),
    parentId: Joi.string()
        .optional()
        .allow(null)
        .pattern(/^[0-9a-fA-F]{24}$/) 
        .messages({
            "string.pattern.base": "Invalid parentId format.",
        }),
    type: Joi.number()
        .required()
        .valid(0, 1) 
        .messages({
            "number.base": "Type should be a number (0 for category, 1 for subcategory).",
            "any.only": "Type must be either 0 (category) or 1 (subcategory).",
        }),
});
