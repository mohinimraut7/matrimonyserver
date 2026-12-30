const express = require("express");
const router = express.Router();
const upload = require("../middlewares/uploadProfilePhoto");
const auth = require("../middlewares/auth"); // 🆕
const ownProfile = require("../middlewares/ownProfile"); // 🆕
const { checkPlan } = require("../middlewares/requirePlan"); // 🆕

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
// 🔒 बंद केले: OTP शिवाय कोणाच्याही mobile number ने login होत होते
// router.post("/loginByMobile",loginByMobile);

// 🆕 Forgot / Reset password (mobile OTP)
router.post("/forgotPassword/sendOtp", sendResetOtp);
router.post("/forgotPassword/reset", resetPassword);



// ✅ Update user by id
// router.patch("/users/:id", updateUser);

router.get("/getUsers", auth, checkPlan, getUsers); // 🆕 login; plan नसेल तर मर्यादित माहिती

router.delete("/deleteUser/:id", auth, ownProfile, deleteUser); // 🔒 फक्त स्वतःचे account

router.patch("/users/:id/profile", auth, ownProfile, upload.single("photo"), saveProfile); // 🔒 फक्त स्वतःची profile

router.get("/users/:id/profile", auth, checkPlan, getProfile);  // Get profile (plan नसेल तर मर्यादित माहिती)


module.exports = router;
