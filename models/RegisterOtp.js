const mongoose = require("mongoose");

// 🆕 Registration साठी mobile OTP (expire झाल्यावर MongoDB आपोआप delete करतो)
const registerOtpSchema = new mongoose.Schema({
  mobileNumber: { type: String, required: true, unique: true },
  otpHash:      { type: String, required: true },
  attempts:     { type: Number, default: 0 },
  sentAt:       { type: Date, required: true },
  expiresAt:    { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model("RegisterOtp", registerOtpSchema);
