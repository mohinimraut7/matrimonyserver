const mongoose = require("mongoose");

// 🆕 Payment orders (Razorpay सारखीच fields)
const paymentSchema = new mongoose.Schema(
  {
    userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    orderId:   { type: String, required: true, unique: true },
    paymentId: { type: String },
    plan:      { type: String, required: true },   // monthly | yearly
    amount:    { type: Number, required: true },   // paise मध्ये
    currency:  { type: String, default: "INR" },
    status:    { type: String, default: "created" }, // created | paid
    mode:      { type: String, default: "dummy" },   // dummy | live
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
