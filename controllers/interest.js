const Interest = require("../models/Interest");
const { cardProfile } = require("../utils/profileView");

// 🆕 GET — मी पाठवलेले (sent) आणि मला आलेले (received). इतर कोणाचे दिसत नाहीत.
exports.getInterests = async (req, res) => {
  try {
    const [sent, received] = await Promise.all([
      Interest.find({ senderId: req.user.id }).sort({ createdAt: 1 }).populate("receiverId", "-password"),
      Interest.find({ receiverId: req.user.id }).sort({ createdAt: -1 }).populate("senderId", "-password"),
    ]);

    return res.status(200).json({
      success: true,
      sent: sent.filter((r) => r.receiverId).map((r) => cardProfile(r.receiverId, req.isPaid)),
      received: received.filter((r) => r.senderId).map((r) => cardProfile(r.senderId, req.isPaid)),
    });
  } catch (error) {
    console.log("Get Interests Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 SEND
exports.sendInterest = async (req, res) => {
  try {
    const row = { senderId: req.user.id, receiverId: req.params.profileId };
    await Interest.updateOne(row, { $setOnInsert: row }, { upsert: true });
    return res.status(200).json({ success: true, message: "Interest Sent ✅" });
  } catch (error) {
    if (error.code === 11000) return res.status(200).json({ success: true, message: "Interest Sent ✅" });
    console.log("Send Interest Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 REMOVE — फक्त स्वतः पाठवलेला interest
exports.removeInterest = async (req, res) => {
  try {
    await Interest.deleteOne({ senderId: req.user.id, receiverId: req.params.profileId });
    return res.status(200).json({ success: true, message: "Interest Removed ✅" });
  } catch (error) {
    console.log("Remove Interest Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};
