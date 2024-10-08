const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const maintenanceReportSchema = new Schema({
afterTypeChange: {
    type: Boolean
},
attachments: {
    type: Array,
},
clientSiteId: {
    type: mongoose.Schema.ObjectId,
    ref: "Site"
},
details: {
    type: String
},
emailClient: {
    type: Boolean
},
maintenanceTypeId: {
    type: mongoose.Schema.ObjectId,
    ref: "Type"
},
notification: {
    type: String
},
typeIfOther: {
    type: String
},
userId: {
    type: mongoose.Schema.ObjectId,
    ref: "Officer"
},
}, 
{ timestamps: true }
);

const MaintenanceReport = mongoose.model('MaintenanceReport', maintenanceReportSchema);
module.exports = MaintenanceReport;