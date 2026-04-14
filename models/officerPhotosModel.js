const mongoose = require("mongoose");

const officerPhotosSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'Officer' },
  photos: [{ type: Object }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('OfficerPhotos', officerPhotosSchema);