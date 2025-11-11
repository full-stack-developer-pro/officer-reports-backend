const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const officerFireSchema = new Schema({
userId: {
    type: mongoose.Schema.ObjectId,
    ref: "Officer"
},
hireDate: {
    type: Date
}, 
actionDate: {
    type: Date
},
reasonsForAction: {
    type: Array
},
comments: {
    type: String
}
}, { timestamps: true }
);

const OfficerFire = mongoose.model('OfficerFire', officerFireSchema);
module.exports = OfficerFire;