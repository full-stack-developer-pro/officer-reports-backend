const mongoose = require("mongoose");

const fieldInspectionSchema = new mongoose.Schema({
    entityId: {
        type: String,
    },
    additionalComments: {
        type: String
    },
    adminQuestions: {
        type: Boolean
    },
    adminQuestionDetail: {
        type: String
    },
    alert: {
        type: Boolean,
    },
    alertDetail: {
        type: String,
    },
    inspectedOfficerOther: {
        type: String,
    },
    inspectedOfficer: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    clientSiteId: {
        type: mongoose.Schema.ObjectId,
        ref: "Site"
    },
    userId: {
        type: mongoose.Schema.ObjectId,
        ref: "Officer"
    },
    createdAccuracyFeet: {
        type: Number,
    },
    createdDistanceFromSiteFeet: {
        type: Number
    },
    createdHasLocationInfo: {
        type: Boolean
    },
    createdLatitude: {
        type: Number
    },
    createdLongitude: {
        type: Number
    },
    DARCompleted: {
        type: String
    },
    DARCompletedDetail: {
        type: String
    },
    deviceInfo: {
        type: String
    },
    deviceType: {
        type: String
    },
    distracted: {
        type: Boolean
    },
    distractedDetail: {
        type: String
    },
    knowPostOrders: {
        type: Boolean
    },
    knowPostOrdersDetail: {
        type: String
    },
    meetClient: {
        type: Boolean
    },
    meetClientDetail: {
        type: String
    },
    officerAttachments: [
        {
            _id: { type: mongoose.Schema.Types.ObjectId },
            path: { type: String },
            url: { type: String },
            description: { type: String },
            userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Officer' },
            uploadedDate: { type: String },
        }
    ],
    openedAccuracyFeet: {
        type: Number
    },
    openedDateUtc: {
        type: String
    },
    openedDistanceFromSiteFeet: {
        type: Number
    },
    openedHasLocationInfo: {
        type: Boolean,
    },
    openedLatitude: {
        type: Number
    },
    openedLongitude: {
        type: Number
    },
    properUniform: {
        type: Boolean
    },
    properUniformDetail: {
        type: String,
    },
    properlyGroomed: {
        type: Boolean,
    },
    properlyGroomedDetail: {
        type: String
    },
    validLicenses: {
        type: Boolean
    },
    validLicensesDetail: {
        type: String
    },
    vehicleDocsDetail: {
        type: String
    },
    vehicleConditionDetail: {
        type: String
    },
    vehicleDocsPresent: {
        type: String,
    },
    vehicleDocsPresentDetail: {
        type: String,
    },
    vehicleGoodCondition: {
        type: String
    },
    vehicleAttachments: [
        {
            _id: { type: mongoose.Schema.Types.ObjectId },
            path: { type: String },
            url: { type: String },
            description: { type: String },
            userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Officer' },
            uploadedDate: { type: String },
        }
    ],
    vehicleServiceRequired: {
        type: String
    },
    vehicleServiceRequiredDetail: {
        type: String
    },
    isApproved: {
        type: String,
        default: "No"
    },
    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Officer"
    },
    approvedDate: {
        type: String,
        default: null
    },
    visibleToClientSite: {
        type: String,
        default: "yes"
    },
    activityType: {
        type: String,
        default: "Field-Inspection"
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSendToClient: {
        type: Boolean,
    }
},
    { timestamps: true },
);

const FieldInspection = mongoose.model('FieldInspection', fieldInspectionSchema);

module.exports = FieldInspection;