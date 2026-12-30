const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const { requirePlan, checkPlan } = require("../middlewares/requirePlan");
const checkProfileId = require("../middlewares/checkProfileId");
const { getShortlist, addShortlist, removeShortlist } = require("../controllers/shortlist");
const { getInterests, sendInterest, removeInterest } = require("../controllers/interest");
const { getChats, getMessages, sendMessage } = require("../controllers/chat");
const { askBot } = require("../controllers/chatbot");

// 🆕 Shortlist (ज्याची त्यालाच दिसते)
router.get("/shortlist", auth, checkPlan, getShortlist);
router.post("/shortlist/:profileId", auth, checkProfileId, addShortlist);
router.delete("/shortlist/:profileId", auth, checkProfileId, removeShortlist);

// 🆕 Interest (फक्त पाठवणारा आणि ज्याला पाठवला तो)
router.get("/interests", auth, checkPlan, getInterests);
router.post("/interests/:profileId", auth, checkProfileId, sendInterest);
router.delete("/interests/:profileId", auth, checkProfileId, removeInterest);

// 🆕 Chat (फक्त payment नंतर)
router.get("/chats", auth, requirePlan, getChats);
router.get("/chats/:profileId", auth, requirePlan, checkProfileId, getMessages);
router.post("/chats/:profileId", auth, requirePlan, checkProfileId, sendMessage);

// 🆕 Chatbot — automatic उत्तर (फक्त payment नंतर)
router.post("/chatbot", auth, requirePlan, askBot);

module.exports = router;
