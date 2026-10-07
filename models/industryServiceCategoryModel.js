const mongoose = require("mongoose");

const industryServiceCategorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
        },
    },
    { timestamps: true }
);

const IndustryServiceCategory = mongoose.model(
    "IndustryServiceCategory",
    industryServiceCategorySchema
);

module.exports = IndustryServiceCategory;
