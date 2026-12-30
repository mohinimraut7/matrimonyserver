const mongoose = require("mongoose");
const User = require("../models/user");

// 🆕 :profileId बरोबर आहे का? (स्वतःची profile चालत नाही). auth middleware नंतर वापरा.
const checkProfileId = async (req, res, next) => {
  try {
    const { profileId } = req.params;
    if (!mongoose.isValidObjectId(profileId) || profileId === String(req.user.id)) {
      return res.status(400).json({ success: false, message: "Invalid profile ❌" });
    }
    if (!(await User.exists({ _id: profileId }))) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }
    next();
  } catch (error) {
    console.log("Check Profile Id Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

module.exports = checkProfileId;
