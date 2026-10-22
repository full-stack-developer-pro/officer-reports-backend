const mongoose = require("mongoose");

const uploadedLeadSchema = new mongoose.Schema(
    {
        // Backend auto-generated sequential number (1, 2, 3...)
        count: {
            type: Number,
            unique: true,
            index: true,
        },

        // Personal Information
        firstName: {
            type: String,
            trim: true,
            default: "",
        },
        lastName: {
            type: String,
            trim: true,
            default: "",
        },
        title: {
            type: String,
            trim: true,
            default: "",
        },

        // Company Details
        companyName: {
            type: String,
            trim: true,
            default: "",
        },
        companyNameForEmails: {
            type: String,
            trim: true,
            default: "",
        },

        // Contact & Verification Details
        email: {
            type: String,
            trim: true,
            lowercase: true,
            index: true,
            default: "",
        },
        quality: {
            type: String,
            trim: true,
            default: "",
        },
        result: {
            type: String,
            trim: true,
            default: "",
        },
        free: {
            type: String,
            trim: true,
            default: "",
        },
        role: {
            type: String,
            trim: true,
            default: "",
        },
        emailStatus: {
            type: String,
            trim: true,
            default: "",
        },
        millionverifierQuality: {
            type: String,
            trim: true,
            default: "",
        },
        millionverifierResult: {
            type: String,
            trim: true,
            default: "",
        },
        primaryEmailSource: {
            type: String,
            trim: true,
            default: "",
        },
        primaryEmailVerificationSource: {
            type: String,
            trim: true,
            default: "",
        },
        primaryEmailVerifier: {
            type: String,
            trim: true,
            default: "",
        },

        // Organizational / Role Details
        seniority: {
            type: String,
            trim: true,
            default: "",
        },
        departments: {
            type: String,
            trim: true,
            default: "",
        },
        subDepartments: {
            type: String,
            trim: true,
            default: "",
        },
        employees: {
            type: String,
            trim: true,
            default: "",
        },
        industry: {
            type: String,
            trim: true,
            default: "",
        },
        keywords: {
            type: String,
            trim: true,
            default: "",
        },

        // Social & Online Presence
        personLinkedinUrl: {
            type: String,
            trim: true,
            default: "",
        },
        website: {
            type: String,
            trim: true,
            default: "",
        },
        companyLinkedinUrl: {
            type: String,
            trim: true,
            default: "",
        },
        facebookUrl: {
            type: String,
            trim: true,
            default: "",
        },
        twitterUrl: {
            type: String,
            trim: true,
            default: "",
        },

        // Person / Lead Location
        address: {
            type: String,
            trim: true,
            default: "",
        },
        city: {
            type: String,
            trim: true,
            default: "",
        },
        state: {
            type: String,
            trim: true,
            default: "",
        },
        country: {
            type: String,
            trim: true,
            default: "",
        },

        // Company Location & Info
        companyAddress: {
            type: String,
            trim: true,
            default: "",
        },
        companyCity: {
            type: String,
            trim: true,
            default: "",
        },
        companyState: {
            type: String,
            trim: true,
            default: "",
        },
        companyCountry: {
            type: String,
            trim: true,
            default: "",
        },
        companyPhone: {
            type: String,
            trim: true,
            default: "",
        },
        technologies: {
            type: String,
            trim: true,
            default: "",
        },
        annualRevenue: {
            type: String,
            trim: true,
            default: "",
        },

        // Metadata
        uploadedFileName: {
            type: String,
            default: "",
        },
        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "officers",
        },
        raw: {
            type: mongoose.Schema.Types.Mixed,
        },

        // Download Tracking
        isDownloaded: {
            type: Boolean,
            default: false,
            index: true,
        },
        downloadedAt: {
            type: Date,
            default: null,
        },
        downloadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "officers",
            default: null,
        },
        downloadBatchId: {
            type: String,
            default: null,
        },
    },
    {
        timestamps: true,
        strict: "throw",
    }
);

// Virtual for full name
uploadedLeadSchema.virtual("fullName").get(function () {
    return `${this.firstName || ""} ${this.lastName || ""}`.trim();
});

// Auto-assign count if created individually via .save()
uploadedLeadSchema.pre("save", async function (next) {
    if (this.primaryEmailVerificationSource && !this.primaryEmailVerifier) {
        this.primaryEmailVerifier = this.primaryEmailVerificationSource;
    } else if (this.primaryEmailVerifier && !this.primaryEmailVerificationSource) {
        this.primaryEmailVerificationSource = this.primaryEmailVerifier;
    }

    if (this.isNew && (this.count === undefined || this.count === null)) {
        try {
            const last = await this.constructor.findOne().sort({ count: -1 }).select("count").lean();
            this.count = last && typeof last.count === "number" ? last.count + 1 : 1;
        } catch (err) {
            return next(err);
        }
    }
    next();
});

const UploadedLead = mongoose.model("UploadedLead", uploadedLeadSchema);

module.exports = UploadedLead;
