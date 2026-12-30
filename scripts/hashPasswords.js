// 🆕 जुन्या सर्व users चे password एकदाच encrypt करण्यासाठी. Server folder मधून चालवा:
//   node scripts/hashPasswords.js
// पुन्हा चालवले तरी चालते — आधीच encrypt झालेले password बदलत नाहीत.
require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const mongoose = require("mongoose");
const User = require("../models/user");
const { isHashed, hashPassword } = require("../utils/password");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const users = await User.find({ password: { $exists: true, $nin: [null, ""] } }).select("password");
    let done = 0;
    for (const user of users) {
      if (isHashed(user.password)) continue;
      const result = await User.updateOne(
        { _id: user._id, password: user.password },
        { $set: { password: await hashPassword(user.password) } },
        { timestamps: false }
      );
      done += result.modifiedCount;
    }
    console.log(`✅ Total users: ${users.length}, encrypted now: ${done}`);
  } catch (error) {
    console.log("❌ Hash Passwords Error:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
