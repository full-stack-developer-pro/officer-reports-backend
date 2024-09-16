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
alert: {
    type: Boolean,
},
clientSiteId: {
    type: mongoose.Schema.ObjectId,
    ref: "Site"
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
    type: Boolean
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
inspectedOfficer: {
    type: String,
},
knowPostOrders: {
    type: Boolean
},
meetClient: {
    type: Boolean
},
officerAttachments: {
    type: Array
},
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
    type: Boolean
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
validLicenses: {
    type: Boolean
},
vehicleConditionDetail: {
    type: String
},
vehicleDocsPresent: {
    type: String,
},
vehicleGoodCondition: {
    type: String
},
vehicleAttachments: {
    type: Array
},
vehicleServiceRequired: {
    type: String
}
},
{timestamps:true},
);

const FieldInspection = mongoose.model('FieldInspection', fieldInspectionSchema);

module.exports = FieldInspection;