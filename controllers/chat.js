const mongoose = require("mongoose");
const Interest = require("../models/Interest");
const Message = require("../models/Message");
const { cardProfile } = require("../utils/profileView");

// 🆕 Chat फक्त अशा दोघांमध्ये ज्यांच्यात interest पाठवला / आला आहे
const canChat = (a, b) =>
  Interest.exists({ $or: [{ senderId: a, receiverId: b }, { senderId: b, receiverId: a }] });

const NOT_ALLOWED = { success: false, message: "Interest required to chat ❌" };

// 🆕 GET — माझी chat list (शेवटचा message + unread count)
exports.getChats = async (req, res) => {
  try {
    const me = new mongoose.Types.ObjectId(String(req.user.id));

    const [interests, summary] = await Promise.all([
      Interest.find({ $or: [{ senderId: me }, { receiverId: me }] })
        .sort({ createdAt: -1 })
        .populate("senderId receiverId", "-password"),
      Message.aggregate([
        { $match: { $or: [{ senderId: me }, { receiverId: me }] } },
        { $sort: { createdAt: 1 } },
        {
          $group: {
            _id: { $cond: [{ $eq: ["$senderId", me] }, "$receiverId", "$senderId"] },
            lastMessage: { $last: "$text" },
            time: { $last: "$createdAt" },
            unread: {
              $sum: { $cond: [{ $and: [{ $eq: ["$receiverId", me] }, { $eq: ["$read", false] }] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const byUser = new Map(summary.map((s) => [String(s._id), s]));
    const chats = new Map(); // दोघांनी एकमेकांना interest पाठवला तरी एकदाच दिसतो
    interests.forEach(({ senderId, receiverId }) => {
      if (!senderId || !receiverId) return;
      const other = String(senderId._id) === String(me) ? receiverId : senderId;
      const s = byUser.get(String(other._id));
      chats.set(String(other._id), {
        ...cardProfile(other, true),
        lastMessage: s?.lastMessage || "",
        time: s?.time || null,
        unread: s?.unread || 0,
      });
    });

    return res.status(200).json({
      success: true,
      chats: [...chats.values()].sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0)),
    });
  } catch (error) {
    console.log("Get Chats Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 GET — एका व्यक्तीसोबतचे messages (शेवटचे 200)
exports.getMessages = async (req, res) => {
  try {
    const me = String(req.user.id);
    const { profileId } = req.params;
    if (!(await canChat(me, profileId))) return res.status(403).json(NOT_ALLOWED);

    await Message.updateMany({ senderId: profileId, receiverId: me, read: false }, { $set: { read: true } });

    const rows = await Message.find({
      $or: [{ senderId: me, receiverId: profileId }, { senderId: profileId, receiverId: me }],
    }).sort({ createdAt: -1 }).limit(200);

    return res.status(200).json({
      success: true,
      messages: rows.reverse().map((m) => ({
        id: m._id,
        from: String(m.senderId) === me ? "me" : "them",
        text: m.text,
      })),
    });
  } catch (error) {
    console.log("Get Messages Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// 🆕 SEND MESSAGE
exports.sendMessage = async (req, res) => {
  try {
    const me = String(req.user.id);
    const { profileId } = req.params;
    const text = String(req.body?.text || "").trim();
    if (!text || text.length > 1000) {
      return res.status(400).json({ success: false, message: "Invalid message ❌" });
    }
    if (!(await canChat(me, profileId))) return res.status(403).json(NOT_ALLOWED);

    const m = await Message.create({ senderId: me, receiverId: profileId, text });
    return res.status(201).json({ success: true, message: { id: m._id, from: "me", text: m.text } });
  } catch (error) {
    console.log("Send Message Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};
