const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const incedentCheckListSchema = new Schema({
clientSiteId: {
    type: mongoose.Schema.ObjectId,
    ref: "Site"
},
userId: {
    type: mongoose.Schema.ObjectId,
    ref: "Officer"
},
incidentType: {
    type: String
},
step1: {
    type: String
},
step2: {
    type: String
},
step3: {
    type: String
},
step4: {
    type: String
},
step5: {
    type: String
},
}, 
{ timestamps: true }
);

const IncedentChecklist = mongoose.model('IncedentChecklist', incedentCheckListSchema);
module.exports = IncedentChecklist;