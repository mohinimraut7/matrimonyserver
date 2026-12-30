const Shortlist = require("../models/Shortlist");
const { cardProfile } = require("../utils/profileView");

// 🆕 GET — फक्त login केलेल्या user ने shortlist केलेले profiles
exports.getShortlist = async (req, res) => {
  try {
    const rows = await Shortlist.find({ userId: req.user.id })
      .sort({ createdAt: 1 })
      .populate("profileId", "-password");

    return res.status(200).json({
      success: true,
      shortlist: rows.filter((r) => r.profileId).map((r) => cardProfile(r.profileId, req.isPaid)),
    });
  } catch (error) {
    console.log("Get Shortlist Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 ADD
exports.addShortlist = async (req, res) => {
  try {
    const row = { userId: req.user.id, profileId: req.params.profileId };
    await Shortlist.updateOne(row, { $setOnInsert: row }, { upsert: true });
    return res.status(200).json({ success: true, message: "Profile Shortlisted ✅" });
  } catch (error) {
    if (error.code === 11000) return res.status(200).json({ success: true, message: "Profile Shortlisted ✅" });
    console.log("Add Shortlist Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 REMOVE
exports.removeShortlist = async (req, res) => {
  try {
    await Shortlist.deleteOne({ userId: req.user.id, profileId: req.params.profileId });
    return res.status(200).json({ success: true, message: "Removed from shortlist ✅" });
  } catch (error) {
    console.log("Remove Shortlist Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};
