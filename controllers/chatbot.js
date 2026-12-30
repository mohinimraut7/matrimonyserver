const User = require("../models/user");
const Shortlist = require("../models/Shortlist");
const Interest = require("../models/Interest");
const { getBotReply } = require("../utils/botReplies");

// 🆕 CHATBOT — automatic उत्तर (फक्त स्वतःच्या account ची माहिती वापरतो)
exports.askBot = async (req, res) => {
  try {
    const me = req.user.id;
    const text = String(req.body?.text || "").trim();
    if (!text || text.length > 1000) {
      return res.status(400).json({ success: false, message: "Invalid message ❌" });
    }

    const [user, shortlist, sent, received] = await Promise.all([
      User.findById(me).select("paymentPlan paymentExpiresAt"),
      Shortlist.countDocuments({ userId: me }),
      Interest.countDocuments({ senderId: me }),
      Interest.countDocuments({ receiverId: me }),
    ]);

    return res.status(200).json({
      success: true,
      reply: getBotReply(text, req.body.lang, {
        plan: user.paymentPlan,
        expiresAt: user.paymentExpiresAt,
        shortlist, sent, received,
      }),
    });
  } catch (error) {
    console.log("Chatbot Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};
