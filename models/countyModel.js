const mongoose = require("mongoose");

const countySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "County name is required."],
            trim: true,
            unique: true,
        },
        region: {
            type: String,
            enum: [
                "Northern California",
                "Southern California",
                "Central California",
                "Other",
            ],
            default: "Southern California",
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

// Virtual to populate cities belonging to this county
countySchema.virtual("cities", {
    ref: "City",
    localField: "_id",
    foreignField: "countyId",
});

const County = mongoose.model("County", countySchema);

module.exports = County;
