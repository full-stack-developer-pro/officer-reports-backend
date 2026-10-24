const mongoose = require("mongoose");

const citySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "City name is required."],
            trim: true,
        },
        countyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "County",
            required: [true, "County ID is required."],
            index: true,
        },
        region: {
            type: String,
            enum: [
                "Northern California",
                "Southern California",
                "Central California",
                "Other",
            ],
            trim: true,
        },
        state: {
            type: String,
            default: "California",
            trim: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Compound index to ensure uniqueness of city within the same county
citySchema.index({ name: 1, countyId: 1 }, { unique: true });

const City = mongoose.model("City", citySchema);

module.exports = City;
