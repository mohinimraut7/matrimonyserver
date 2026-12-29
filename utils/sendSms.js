const axios = require("axios");

// 🆕 SMS integration — provider: smsfortius (Jan Samvaad project मधलाच, sender ID SAAVIT)
// SMS_MODE=live नसेल तोपर्यंत dummy: खरा SMS जात नाही, OTP नेहमी 111111
const isSmsLive = () => process.env.SMS_MODE === "live";

// 🆕 Approved OTP template (Fortius panel: "verification code1", sender SAAVIT)
// ID आणि text ची जोडी आहे — एक बदलला तर दुसरा पण बदला
const OTP_TEMPLATE = {
  id: () => "1677100000000391223",
  text: ({ otp }) =>
    `Your Mobile verification code is ${otp}. For your security, please do not share this code with anyone. SAAVI INFINET`,
};

// ⚠️ DLT / provider कडे approve झालेला text आणि इथला text अगदी सारखाच हवा
const TEMPLATES = {
  REGISTER: {
    id: () => process.env.SMS_TEMPLATE_ID_REGISTER,
    text: ({ userId }) =>
      `Congratulations! Your registration on MAJHA JODIDAR is successful. Your User ID is ${userId}. Please login to complete your profile. SAAVI INFINET`,
  },
  REGISTER_OTP: OTP_TEMPLATE,
  RESET_OTP: OTP_TEMPLATE,
};

// यशस्वी झाल्यास true, नाहीतर false (error throw करत नाही)
const sendSms = async (mobile, templateName, vars) => {
  const template = TEMPLATES[templateName];
  const message = template.text(vars);

  // Template ID नसेल (उदा. Congratulations) तर तो SMS dummy — फक्त log मध्ये दिसतो
  if (!isSmsLive() || !template.id()) {
    console.log(`📩 [DUMMY SMS] ${mobile}: ${message}`);
    return true;
  }

  try {
    const values = { mobile, message, templateId: template.id() };
    const url = process.env.SMS_API_URL.replace(
      /\{(mobile|message|templateId)\}/g,
      (_, key) => encodeURIComponent(values[key])
    );
    const res = await axios.get(url, { timeout: 10000 });
    console.log(`📩 SMS ${templateName} response:`, res.data);
    return true;
  } catch (error) {
    console.log(`SMS ${templateName} Error:`, error.message);
    return false;
  }
};

module.exports = { sendSms, isSmsLive };
