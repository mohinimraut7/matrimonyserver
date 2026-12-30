// 🆕 Chatbot चे प्रश्न (keywords) आणि उत्तरे. नवीन प्रश्न जोडायचा असेल तर फक्त INTENTS मध्ये एक entry वाढवा.
// keywords: इंग्रजी + मराठी + रोमन मराठी. 4 किंवा जास्त अक्षरांचा keyword शब्दाच्या सुरुवातीशी जुळतो,
// त्यापेक्षा लहान keyword पूर्ण शब्दाशी जुळतो.

const formatDate = (date, lang) =>
  new Date(date).toLocaleDateString(lang === "mr" ? "mr-IN" : "en-IN", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
  });

const INTENTS = [
  {
    keywords: ["fraud", "scam", "fake", "cheat", "report", "block", "फसव", "फेक", "खोट", "fasav", "khot"],
    en: () => "Never send money, OTPs, passwords or bank details to anyone you meet here. If a profile feels wrong, stop replying. Meet for the first time in a public place, along with your family.",
    mr: () => "इथे भेटलेल्या कोणालाही पैसे, OTP, पासवर्ड किंवा बँकेची माहिती देऊ नका. एखादी प्रोफाइल संशयास्पद वाटली तर उत्तर देणे थांबवा. पहिली भेट सार्वजनिक ठिकाणी आणि कुटुंबासोबत घ्या.",
  },
  {
    keywords: ["password", "पासवर्ड", "otp"],
    en: () => "Log out, open the Login page and choose the forgot / reset password link. An OTP is sent to your registered mobile number. Passwords must be changed every 3 months.",
    mr: () => "लॉगआउट करून लॉगिन पेजवर जा आणि पासवर्ड रीसेटची लिंक निवडा. तुमच्या नोंदणीकृत मोबाईलवर OTP येईल. पासवर्ड दर 3 महिन्यांनी बदलावा लागतो.",
  },
  {
    keywords: ["privacy", "private", "safe", "secure", "hide", "who can see", "visible", "गोपनीय", "सुरक्षित", "कोणाला दिस", "लपव", "konala dis", "surakshit"],
    en: () => "Members without a plan see only your photo, name, qualification and age. Members with an active plan see your full profile, including your mobile number. Your shortlist is visible only to you, and an interest only to you and the person you sent it to.",
    mr: () => "प्लॅन नसलेल्या सदस्यांना तुमचा फक्त फोटो, नाव, शिक्षण आणि वय दिसते. चालू प्लॅन असलेल्या सदस्यांना मोबाईल नंबरसह पूर्ण प्रोफाइल दिसते. तुमची शॉर्टलिस्ट फक्त तुम्हाला दिसते आणि स्वारस्य फक्त तुम्हाला व ज्यांना पाठवले त्यांनाच दिसते.",
  },
  {
    keywords: ["shortlist", "शॉर्टलिस्ट", "save profile"],
    en: (d) => `You have ${d.shortlist} shortlisted profile(s). To add one, open a profile and press Shortlist. To see them all, use the Shortlist icon at the top. You can open any of them and send an interest.`,
    mr: (d) => `तुमच्या शॉर्टलिस्टमध्ये ${d.shortlist} प्रोफाइल आहेत. नवीन जोडण्यासाठी प्रोफाइल उघडून "शॉर्टलिस्ट" दाबा. सर्व पाहण्यासाठी वरचा शॉर्टलिस्ट आयकॉन वापरा. तिथून प्रोफाइल उघडून स्वारस्यही पाठवता येते.`,
  },
  {
    keywords: ["interest", "स्वारस्य", "इंटरेस्ट", "request"],
    en: (d) => `You have received ${d.received} interest(s) and sent ${d.sent}. To send one, open a profile and press Send Interest. The heart icon at the top shows both lists.`,
    mr: (d) => `तुम्हाला ${d.received} स्वारस्ये आली आहेत आणि तुम्ही ${d.sent} पाठवली आहेत. पाठवण्यासाठी प्रोफाइल उघडून "स्वारस्य पाठवा" दाबा. दोन्ही याद्या वरच्या हृदयाच्या आयकॉनमध्ये दिसतात.`,
  },
  {
    keywords: ["chat", "message", "talk", "चॅट", "मेसेज", "संदेश", "बोल", "bolay", "bolu", "bolna"],
    en: () => "You can chat with members you sent an interest to, or who sent one to you. Choose their name in the list on the Messages page. They also need an active plan to read and reply.",
    mr: () => "ज्यांना तुम्ही स्वारस्य पाठवले किंवा ज्यांनी तुम्हाला पाठवले त्यांच्याशी चॅट करता येते. संदेश पेजवरील यादीतून त्यांचे नाव निवडा. संदेश वाचण्यासाठी आणि उत्तर देण्यासाठी त्यांचाही प्लॅन चालू हवा.",
  },
  {
    keywords: ["plan", "payment", "price", "premium", "membership", "validity", "valid", "expire", "expiry", "renew", "प्लॅन", "प्लान", "पेमेंट", "वैधता", "किंमत", "नूतनीकरण", "मुदत", "paise", "पैसे", "mudat"],
    en: (d) => `Your plan is ${d.plan === "yearly" ? "1 Year" : "1 Month"} and is valid till ${formatDate(d.expiresAt, "en")}. You can renew it from the Payment page after it expires.`,
    mr: (d) => `तुमचा प्लॅन ${d.plan === "yearly" ? "1 वर्षाचा" : "1 महिन्याचा"} आहे आणि ${formatDate(d.expiresAt, "mr")} पर्यंत वैध आहे. मुदत संपल्यावर पेमेंट पेजवरून नूतनीकरण करता येते.`,
  },
  {
    keywords: ["match", "search", "find", "filter", "bride", "groom", "जुळण", "शोध", "स्थळ", "फिल्टर", "मुलगी", "मुलगा", "वधू", "वर", "shodh", "sthal", "mulgi", "mulga"],
    en: () => "Open Matches from the top menu. You can filter by age, marital status, caste, education and city, or search by name. Press Connect to open a profile.",
    mr: () => "वरच्या मेनूमधून जुळण्या पेज उघडा. वय, वैवाहिक स्थिती, जात, शिक्षण आणि शहर यानुसार फिल्टर करता येते किंवा नावाने शोधता येते. प्रोफाइल उघडण्यासाठी \"जोडा\" दाबा.",
  },
  {
    keywords: ["profile", "photo", "edit", "update", "change", "प्रोफाइल", "फोटो", "बदल", "संपादित", "माहिती", "badal", "mahiti"],
    en: () => "Press your photo at the top right to open My Profile, then choose Edit Profile. You can change your details, photo and partner preferences there.",
    mr: () => "वर उजवीकडील तुमच्या फोटोवर क्लिक करून माझी प्रोफाइल उघडा आणि \"प्रोफाइल संपादित करा\" निवडा. तिथे माहिती, फोटो आणि जोडीदाराच्या अपेक्षा बदलता येतात.",
  },
  {
    keywords: ["thanks", "thank", "धन्यवाद", "आभार", "dhanyavad", "dhanyawad"],
    en: () => "You're welcome! Wishing you the best in finding your partner.",
    mr: () => "धन्यवाद! तुम्हाला योग्य जोडीदार मिळो ही शुभेच्छा.",
  },
  {
    keywords: ["hi", "hello", "hey", "help", "नमस्कार", "नमस्ते", "हाय", "हॅलो", "मदत", "namaskar", "namaste", "madat"],
    en: () => "Namaskar! Ask me about matches, shortlist, interests, chat, your plan, your profile, password or privacy.",
    mr: () => "नमस्कार! जुळण्या, शॉर्टलिस्ट, स्वारस्य, चॅट, प्लॅन, प्रोफाइल, पासवर्ड किंवा गोपनीयता याबद्दल विचारा.",
  },
];

const FALLBACK = {
  en: () => "Sorry, I don't have an answer to that. I can help with matches, shortlist, interests, chat, your plan, your profile, password and privacy.",
  mr: () => "माफ करा, याचे उत्तर माझ्याकडे नाही. मी जुळण्या, शॉर्टलिस्ट, स्वारस्य, चॅट, प्लॅन, प्रोफाइल, पासवर्ड आणि गोपनीयता याबद्दल मदत करू शकतो.",
};

const ROMAN_MARATHI = ["aahe", "ahe", "kasa", "kase", "kashi", "mala", "maza", "majha", "mazi", "majhi", "maze", "majhe", "kay", "kiti", "kuthe", "konala", "sampla", "pathvu", "pathvaycha"];

const matches = (keyword, text, words) => {
  if (keyword.includes(" ")) return text.includes(keyword);
  return words.some((w) => (keyword.length >= 4 ? w.startsWith(keyword) : w === keyword));
};

// data: { plan, expiresAt, shortlist, sent, received }
const getBotReply = (message, uiLang, data) => {
  const text = message.toLowerCase();
  const words = text.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  const isMarathi = /[\u0900-\u097F]/.test(text) || words.some((w) => ROMAN_MARATHI.includes(w));
  const lang = isMarathi || uiLang === "mr" ? "mr" : "en";

  // सर्वात जास्त keywords जुळणारे उत्तर; सारखे असतील तर यादीत आधी असलेले
  let best = null;
  let bestScore = 0;
  INTENTS.forEach((intent) => {
    const score = intent.keywords.filter((k) => matches(k, text, words)).length;
    if (score > bestScore) { best = intent; bestScore = score; }
  });

  return (best || FALLBACK)[lang](data);
};

module.exports = { getBotReply };
