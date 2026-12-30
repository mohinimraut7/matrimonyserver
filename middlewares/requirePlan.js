const User = require("../models/user");

// 🆕 Plan चालू आहे का? (paid + expiry date पुढची)
const isPlanActive = (user) =>
  user.paymentStatus === "paid" && !!user.paymentExpiresAt && user.paymentExpiresAt > new Date();

// 🆕 Plan नसेल किंवा संपला असेल तर block. auth middleware नंतर वापरा.
// स्वतःची profile नेहमी उघडते.
const requirePlan = async (req, res, next) => {
  try {
    if (req.params.id && req.params.id === String(req.user.id)) return next();

    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }
    if (!isPlanActive(user)) {
      return res.status(402).json({
        success: false,
        code: "PLAN_REQUIRED",
        message: "Active plan required ❌",
      });
    }
    next();
  } catch (error) {
    console.log("Require Plan Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 Block करत नाही, फक्त req.isPaid सांगतो (payment नसेल तर मर्यादित माहिती द्यायला)
const checkPlan = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }
    req.isPaid = isPlanActive(user);
    next();
  } catch (error) {
    console.log("Check Plan Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

module.exports = { isPlanActive, requirePlan, checkPlan };
