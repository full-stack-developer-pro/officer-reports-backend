const mongoose = require("mongoose");

const BombBombOAuthTokenSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    default: "primary",
  },
  encryptedAccessToken: {
    type: String,
    required: true,
  },
  encryptedRefreshToken: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
}, { timestamps: true });

module.exports = mongoose.model("BombBombOAuthToken", BombBombOAuthTokenSchema);
