const express = require("express");
const router = express.Router();
const upload = require("../middlewares/uploadProfilePhoto");
const auth = require("../middlewares/auth"); // 🆕
const { requirePlan } = require("../middlewares/requirePlan"); // 🆕

const {
  registerUser,
  loginUser,
  loginByMobile,
  updateUser,
  getUsers,
  deleteUser,
  saveProfile, getProfile,
  sendResetOtp, resetPassword
} = require("../controllers/user");

// ✅ Register
router.post("/register/sendOtp", registerUser); // 🆕 validation + mobile OTP पाठवतो, account बनत नाही
router.post("/register", registerUser);

// ✅ Login
router.post("/login", loginUser);
router.post("/loginByMobile",loginByMobile);

// 🆕 Forgot / Reset password (mobile OTP)
router.post("/forgotPassword/sendOtp", sendResetOtp);
router.post("/forgotPassword/reset", resetPassword);



// ✅ Update user by id
// router.patch("/users/:id", updateUser);

router.get("/getUsers", auth, requirePlan, getUsers); // 🆕 login + active plan

router.delete("/deleteUser/:id",deleteUser);

router.patch("/users/:id/profile", upload.single("photo"), saveProfile);

router.get("/users/:id/profile", auth, requirePlan, getProfile);  // Get profile


module.exports = router;
