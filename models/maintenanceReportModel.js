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
    type: String
},
notification: {
    type: String
},
typeIfOther: {
    type: String
},
userId: {
    type: String
},
}, 
{ timestamps: true }
);

const MaintenanceReport = mongoose.model('MaintenanceReport', maintenanceReportSchema);
module.exports = MaintenanceReport;