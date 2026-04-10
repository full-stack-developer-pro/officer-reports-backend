// models/UserToken.js
const mongoose = require('mongoose');

const userTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fcmToken: { type: String, required: true },
},
{  timestamps: true,}
);

const UserToken = mongoose.model('UserToken', userTokenSchema);

module.exports = UserToken;