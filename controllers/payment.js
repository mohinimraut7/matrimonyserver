const crypto = require("crypto");
const User = require("../models/user");
const Payment = require("../models/Payment");
const { isPlanActive } = require("../middlewares/requirePlan");

// ⚠️ DUMMY PAYMENT — खरे पैसे जात नाहीत.
// Razorpay live करताना फक्त "RAZORPAY:" लिहिलेल्या 2 जागा बदलायच्या.

const dummyId = (prefix) => `${prefix}_dummy_${crypto.randomBytes(8).toString("hex")}`;

// 🆕 Plans — रक्कम .env मधून (रुपये)
const getPlans = () => ({
  monthly: { months: 1,  amount: Math.round(Number(process.env.PLAN_MONTHLY_AMOUNT || 499) * 100) },
  yearly:  { months: 12, amount: Math.round(Number(process.env.PLAN_YEARLY_AMOUNT || 4999) * 100) },
});

const addMonths = (date, months) => {
  const d = new Date(date);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() !== day) d.setDate(0); // 31 Jan + 1 महिना = 28/29 Feb
  return d;
};

// 🆕 GET PLANS + सध्याची payment स्थिती
exports.getPaymentPlans = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }
    return res.status(200).json({
      success: true,
      plans: Object.entries(getPlans()).map(([id, plan]) => ({ id, ...plan })),
      alreadyPaid: isPlanActive(user),
      plan: user.paymentPlan,
      expiresAt: user.paymentExpiresAt,
    });
  } catch (error) {
    console.log("Get Plans Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// ✅ CREATE ORDER
exports.createOrder = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }
    if (isPlanActive(user)) {
      return res.status(200).json({
        success: true,
        message: "Payment already done ✅",
        alreadyPaid: true,
        plan: user.paymentPlan,
        expiresAt: user.paymentExpiresAt,
      });
    }

    const plan = String(req.body?.plan || "");
    const plans = getPlans();
    if (!Object.hasOwn(plans, plan)) {
      return res.status(400).json({ success: false, message: "Invalid plan ❌" });
    }
    const { amount } = plans[plan]; // paise

    // RAZORPAY: इथे razorpay.orders.create({ amount, currency: "INR" }) चा order id घ्या
    const orderId = dummyId("order");

    const payment = await Payment.create({ userId: user._id, orderId, plan, amount });

    return res.status(201).json({
      success: true,
      message: "Order Created ✅",
      dummy: true,
      order: { id: payment.orderId, amount: payment.amount, currency: payment.currency },
    });

  } catch (error) {
    console.log("Create Order Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// ✅ VERIFY PAYMENT
exports.verifyPayment = async (req, res) => {
  try {
    const orderId = String(req.body?.razorpay_order_id || "");

    // RAZORPAY: इथे razorpay_signature verify करा आणि razorpay_payment_id वापरा
    const paymentId = dummyId("pay");

    const payment = await Payment.findOneAndUpdate(
      { orderId, userId: req.user.id, status: "created" },
      { $set: { status: "paid", paymentId } }
    );
    if (!payment) {
      return res.status(400).json({ success: false, message: "Invalid order ❌" });
    }

    // 🆕 Plan नुसार validity: 1 महिना / 1 वर्ष
    const expiresAt = addMonths(new Date(), getPlans()[payment.plan].months);
    await User.updateOne(
      { _id: req.user.id },
      { $set: { paymentStatus: "paid", paymentPlan: payment.plan, paymentExpiresAt: expiresAt } }
    );

    return res.status(200).json({
      success: true,
      message: "Payment Successful ✅",
      paymentId,
      plan: payment.plan,
      expiresAt,
    });

  } catch (error) {
    console.log("Verify Payment Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};
