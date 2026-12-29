const mongoose = require("mongoose");

// 🆕 Password reset साठी OTP (expire झाल्यावर MongoDB आपोआप delete करतो)
const otpSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  otpHash:   { type: String, required: true },
  attempts:  { type: Number, default: 0 },
  sentAt:    { type: Date, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model("Otp", otpSchema);
