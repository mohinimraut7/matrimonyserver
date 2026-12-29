const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const { getPaymentPlans, createOrder, verifyPayment } = require("../controllers/payment");

// 🆕 Payment (सध्या dummy, नंतर Razorpay)
router.get("/payment/plans", auth, getPaymentPlans);
router.post("/payment/createOrder", auth, createOrder);
router.post("/payment/verify", auth, verifyPayment);

module.exports = router;
