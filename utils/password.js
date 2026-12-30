const bcrypt = require("bcryptjs");

// 🆕 Password encrypt (bcrypt hash)
const isHashed = (value) => /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value || "");

const hashPassword = (password) => bcrypt.hash(String(password), 10);

// जुने users: encrypt न झालेला password असेल तरी login चालू राहते
const comparePassword = async (password, saved) => {
  if (!password || !saved) return false;
  return isHashed(saved) ? bcrypt.compare(String(password), saved) : String(password) === saved;
};

module.exports = { isHashed, hashPassword, comparePassword };
