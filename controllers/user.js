const User = require("../models/user");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const Otp = require("../models/Otp");
const RegisterOtp = require("../models/RegisterOtp");
const { sendSms, isSmsLive } = require("../utils/sendSms");
const { isHashed, hashPassword, comparePassword } = require("../utils/password"); // 🆕
const { limitedProfile } = require("../utils/profileView"); // 🆕

// 🆕 Password / OTP settings
const PASSWORD_EXPIRY_MONTHS = 3;
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_RESEND_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;

const hashOtp = (otp) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(String(otp)).digest("hex");

const isPasswordExpired = (changedAt) => {
  const expiry = new Date(changedAt);
  expiry.setMonth(expiry.getMonth() + PASSWORD_EXPIRY_MONTHS);
  return new Date() >= expiry;
};

// Dummy OTP (111111) चालू असेपर्यंत old password नेहमी compulsory
const isOldPasswordRequired = () =>
  !isSmsLive() || process.env.FORGOT_OLD_PASSWORD_REQUIRED !== "false";



// 🆕 Registration OTP पाठवा
const sendRegisterOtp = async (mobileNumber, res) => {
  const lastOtp = await RegisterOtp.findOne({ mobileNumber });
  if (lastOtp && Date.now() - lastOtp.sentAt.getTime() < OTP_RESEND_MS) {
    return res.status(429).json({
      success: false,
      message: "Please wait 30 seconds before requesting a new OTP ❌",
    });
  }

  const otp = isSmsLive() ? String(crypto.randomInt(100000, 1000000)) : "111111";
  const now = Date.now();
  await RegisterOtp.findOneAndUpdate(
    { mobileNumber },
    {
      $set: {
        otpHash: hashOtp(otp),
        attempts: 0,
        sentAt: new Date(now),
        expiresAt: new Date(now + OTP_EXPIRY_MS),
      },
    },
    { upsert: true }
  );

  const sent = await sendSms(mobileNumber, "REGISTER_OTP", { otp });
  if (!sent) {
    await RegisterOtp.deleteOne({ mobileNumber });
    return res.status(502).json({ success: false, message: "OTP could not be sent. Please try again ❌" });
  }

  return res.status(200).json({
    success: true,
    message: "OTP Sent Successfully ✅",
    mobile: `******${mobileNumber.slice(-4)}`,
    ...(isSmsLive() ? {} : { dummyOtp: otp }),
  });
};

// ✅ REGISTER USER
exports.registerUser = async (req, res) => {
  try {
    let {
      fullName,
      userName,
      firstName,
      lastName, 
      mobileNumber,
      email,
      password,
      lookingFor,
      role,
      departmentName,
      office,
      departmentCategory,
    } = req.body;

    // Trim & normalize
    fullName          = fullName?.trim();
    userName          = userName?.trim().toLowerCase();
    firstName         = firstName?.trim();
    lastName          = lastName?.trim();
    mobileNumber      = mobileNumber?.trim();
    email             = email?.trim().toLowerCase();
    lookingFor        = lookingFor?.trim();
    departmentName    = departmentName?.trim();
    office            = office?.trim();
    departmentCategory = departmentCategory?.trim();

    // Validation
    // if (!fullName || !userName || !mobileNumber || !email || !password) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "All fields required ❌",
    //   });
    // }

    // Mobile number format check (10 digits)
    if (!/^\d{10}$/.test(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mobile number ❌ (10 digits required)",
      });
    }

    // Email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address ❌",
      });
    }

    // Check duplicate userName
    const existingUserName = await User.findOne({ userName });
    if (existingUserName) {
      return res.status(409).json({
        success: false,
        message: "Username already exists ❌",
      });
    }

    // Check duplicate email
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "Email already registered ❌",
      });
    }

    // Check duplicate mobile
    const existingMobile = await User.findOne({ mobileNumber });
    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: "Mobile number already registered ❌",
      });
    }

    // 🆕 /register/sendOtp — इथपर्यंत validation OK, आता फक्त OTP पाठवा
    if (req.path === "/register/sendOtp") {
      return sendRegisterOtp(mobileNumber, res);
    }

    // 🆕 /register — mobile OTP verify झाल्याशिवाय account बनत नाही
    const otpRecord = await RegisterOtp.findOneAndUpdate(
      { mobileNumber, expiresAt: { $gt: new Date() }, attempts: { $lt: OTP_MAX_ATTEMPTS } },
      { $inc: { attempts: 1 } }
    );
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP ❌",
      });
    }
    if (otpRecord.otpHash !== hashOtp(req.body.otp)) {
      return res.status(400).json({ success: false, message: "Invalid OTP ❌" });
    }

    // Create user
    const newUser = await User.create({
      fullName,
      userName,
      firstName,
      lastName,
      mobileNumber,
      email,
      password: password ? await hashPassword(password) : undefined, // 🆕 encrypt
      passwordChangedAt: new Date(), // 🆕
      lookingFor,
      role,
      departmentName,
      office,
      departmentCategory,
    });

    await RegisterOtp.deleteOne({ mobileNumber });

    // 🆕 Congratulations SMS + User ID (SMS fail झाला तरी registration थांबत नाही)
    sendSms(newUser.mobileNumber, "REGISTER", { userId: newUser.userName });

    return res.status(201).json({
      success: true,
      message: "User Registered Successfully ✅",
      user: {
        id:                newUser._id,
        fullName:          newUser.fullName,
        userName:          newUser.userName,
        firstName:         newUser.firstName,
        lastName:          newUser.lastName,
        mobileNumber:      newUser.mobileNumber,
        email:             newUser.email,
        lookingFor:        newUser.lookingFor,
        role:              newUser.role,
        departmentName:    newUser.departmentName,
        office:            newUser.office,
        departmentCategory: newUser.departmentCategory,
      },
    });

  } catch (error) {
    console.log("Register Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error ❌",
    });
  }
};


exports.loginUser = async (req, res) => {
  try {
    const { userName, password } = req.body;

    if (!userName || !password) {
      return res.status(400).json({
        success: false,
        message: "Username आणि Password required आहे ❌",
      });
    }

    const user = await User.findOne({ userName: userName.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User Not Found ❌",
      });
    }

    if (!(await comparePassword(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid Password ❌",
      });
    }

    // 🆕 जुना plain password असेल तर login झाल्यावर encrypt करून save
    if (!isHashed(user.password)) {
      await User.updateOne(
        { _id: user._id, password: user.password },
        { $set: { password: await hashPassword(password) } }
      );
    }

    // 🆕 3 महिन्यांनी password reset compulsory
    if (!user.passwordChangedAt) {
      // जुने users: 3 महिने आजच्या login पासून मोजले जातील
      await User.updateOne({ _id: user._id }, { $set: { passwordChangedAt: new Date() } });
    } else if (isPasswordExpired(user.passwordChangedAt)) {
      return res.status(403).json({
        success: false,
        code: "PASSWORD_EXPIRED",
        message: "Password 3 महिन्यांपेक्षा जुना आहे, कृपया reset करा ❌",
      });
    }

    const token = jwt.sign(
      { id: user._id, userName: user.userName, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login Success ✅",
      token,
      user: {
        id:                 user._id,
        fullName:           user.fullName,
        userName:           user.userName,
        role:               user.role,
        departmentName:     user.departmentName,
        office:             user.office,
        departmentCategory: user.departmentCategory,
      },
    });

  } catch (error) {
    console.log("Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error ❌",
    });
  }
};


// 📁 userController.js मध्ये loginByMobile हे replace करा

exports.loginByMobile = async (req, res) => {
  try {
    const { mobileNo } = req.body;

    console.log("📱 loginByMobile called:", mobileNo);

    if (!mobileNo) {
      return res.status(400).json({ success: false, message: "Mobile number required ❌" });
    }

    const trimmed = mobileNo.toString().trim();

    // mobileNumber OR mobileno — दोन्ही try करतो
    let user = await User.findOne({
      $or: [
        { mobileNumber: trimmed },
        { mobileno: trimmed },
        { mobile: trimmed },
        { phone: trimmed },
      ]
    });

    console.log("🔍 User found:", user ? user.userName : "NOT FOUND");

    // ✅ User नसला तर auto-register करतो
    if (!user) {
      console.log("🆕 User not found — auto registering:", trimmed);

      user = await User.create({
        mobileNumber: trimmed,
        mobileno: trimmed,
        mobile: trimmed,
        userName: `user_${trimmed.slice(-4)}`,   // शेवटचे 4 digits username
        fullName: `User ${trimmed.slice(-4)}`,
        role: "User",
        departmentName: "",
        office: "",
        departmentCategory: "",
      });

      console.log("✅ Auto-registered user:", user.userName);
    }

    const token = jwt.sign(
      { id: user._id, userName: user.userName, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "OTP Login Success ✅",
      token,
      user: {
        id:                 user._id,
        fullName:           user.fullName,
        userName:           user.userName,
        role:               user.role,
        departmentName:     user.departmentName,
        office:             user.office,
        departmentCategory: user.departmentCategory,
      },
    });

  } catch (error) {
    console.log("LoginByMobile Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};


// ✅ GET ALL USERS
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully ✅",
      count: users.length,
      limited: !req.isPaid, // 🆕
      users: req.isPaid ? users : users.map(limitedProfile), // 🆕 payment नसेल तर photo, name, qualification, age
    });
  } catch (error) {
    console.log("Get Users Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};


// ✅ DELETE USER
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }

    return res.status(200).json({
      success: true,
      message: "User Deleted Successfully ✅",
      deletedUser: {
        id:           user._id,
        fullName:     user.fullName,
        userName:     user.userName,
        mobileNumber: user.mobileNumber,
        email:        user.email,
      },
    });

  } catch (error) {
    console.log("Delete Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};



// ✅ SAVE / UPDATE PROFILE

// ✅ SAVE PROFILE (with photo upload)
exports.saveProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const profileFields = {
      // Step 1
      firstName:     req.body.firstName?.trim() || undefined,  // 🆕 (रिकामे असेल तर जुने नाव तसेच राहते)
      lastName:      req.body.lastName?.trim()  || undefined,  // 🆕
      dob:           req.body.dob,
      gender:        req.body.gender,
      maritalStatus: req.body.maritalStatus,
      profileFor:    req.body.profileFor,
      height:        req.body.height,
      weight:        req.body.weight,
      bodyType:      req.body.bodyType,
      complexion:    req.body.complexion,
      mobile:        req.body.mobile,
      about:         req.body.about,
      // Step 2
      motherTongue:  req.body.motherTongue,
      nationality:   req.body.nationality,
      country:       req.body.country,
      currentState:  req.body.currentState,
      currentCity:   req.body.currentCity,
       district:      req.body.district,    // 🆕
      taluka:        req.body.taluka,      // 🆕
      pincode:       req.body.pincode,     // 🆕
      birthCity:     req.body.birthCity,
      birthTime:     req.body.birthTime,
      rashi:         req.body.rashi,
      nakshatra:     req.body.nakshatra,
      gotra:         req.body.gotra,
      manglik:       req.body.manglik,
      // Step 3
      religion:          req.body.religion,
      caste:             req.body.caste,
      customCaste:       req.body.customCaste,   // 🆕
      subCaste:          req.body.subCaste,
      casteNoBar:        req.body.casteNoBar,
      religiousPractice: req.body.religiousPractice,
      community:         req.body.community,
      // Step 4
      fatherName:       req.body.fatherName,
      fatherOccupation: req.body.fatherOccupation,
        fatherDistrict:        req.body.fatherDistrict,         // 🆕
      fatherTaluka:          req.body.fatherTaluka,           // 🆕
      fatherVillage:         req.body.fatherVillage,          // 🆕
      fatherRelativeSurname: req.body.fatherRelativeSurname,  // 🆕
      motherName:       req.body.motherName,
      motherOccupation: req.body.motherOccupation,
       motherDistrict:        req.body.motherDistrict,         // 🆕
      motherTaluka:          req.body.motherTaluka,           // 🆕
      motherVillage:         req.body.motherVillage,          // 🆕
      motherRelativeSurname: req.body.motherRelativeSurname,  // 🆕
      brothers:         req.body.brothers,
      brothersMarried:  req.body.brothersMarried,
      sisters:          req.body.sisters,
      sistersMarried:   req.body.sistersMarried,
      familyType:       req.body.familyType,
      familyValues:     req.body.familyValues,
      familyStatus:     req.body.familyStatus,
      familyLocation:   req.body.familyLocation,
      siblings:req.body.siblings,
      siblingsMarried:req.body.siblingsMarried,
      relativeSurname:req.body.relativeSurname,

      // Step 5
      education:      req.body.education,
      fieldOfStudy:   req.body.fieldOfStudy,
      college:        req.body.college,
      employmentType: req.body.employmentType,
      occupation:     req.body.occupation,
      company:        req.body.company,
      income:         req.body.income,
      workLocation:   req.body.workLocation,
      // Step 6
      diet:      req.body.diet,
      smoking:   req.body.smoking,
      drinking:  req.body.drinking,
      fitness:   req.body.fitness,
      languages: req.body.languages ? JSON.parse(req.body.languages) : [],
      hobbies:   req.body.hobbies   ? JSON.parse(req.body.hobbies)   : [],
      vehicle:   req.body.vehicle,
      property:  req.body.property,
      // Step 7
      partnerAgeMin:        req.body.partnerAgeMin,
      partnerAgeMax:        req.body.partnerAgeMax,
      partnerHeightMin:     req.body.partnerHeightMin,
      partnerHeightMax:     req.body.partnerHeightMax,
      partnerMaritalStatus: req.body.partnerMaritalStatus,
      partnerReligion:      req.body.partnerReligion,
      partnerCaste:         req.body.partnerCaste,
      partnerEducation:     req.body.partnerEducation,
      partnerIncome:        req.body.partnerIncome,
      partnerLocation:      req.body.partnerLocation,
      partnerDiet:          req.body.partnerDiet,
      partnerManglik:       req.body.partnerManglik,
      partnerDesc:          req.body.partnerDesc,
      preferredSurname:     req.body.preferredSurname,   // 🆕
      idDoc:                req.body.idDoc,               // 🆕 (सध्या simple string)
    };

    // ✅ Step 8 — Photo Cloudinary वर upload झाली असेल तर URL save करा
    if (req.file) {
      profileFields.photos   = [req.file.path]; // Cloudinary URL
      profileFields.verified = false;
    }

    // undefined values काढा
    Object.keys(profileFields).forEach(
      key => profileFields[key] === undefined && delete profileFields[key]
    );

    const user = await User.findByIdAndUpdate(
      id,
      { $set: profileFields },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }

    return res.status(200).json({
      success: true,
      message: "Profile Saved Successfully ✅",
      user: { ...user.toObject(), id: user._id }, // 🆕 id — UI ला पुढच्या save साठी लागतो
    });

  } catch (error) {
    console.log("Save Profile Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};

// ✅ GET PROFILE BY ID
exports.getProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User Not Found ❌",
      });
    }

    // 🆕 स्वतःची profile नेहमी पूर्ण; दुसऱ्याची payment नंतरच पूर्ण
    const fullAccess = req.isPaid || id === String(req.user.id);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully ✅",
      limited: !fullAccess, // 🆕
      user: fullAccess ? user : limitedProfile(user), // 🆕
    });

  } catch (error) {
    console.log("Get Profile Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error ❌",
    });
  }
};

// 🆕 SEND OTP — Forgot / Reset password
exports.sendResetOtp = async (req, res) => {
  try {
    const userName = String(req.body?.userName || "").trim().toLowerCase();
    if (!userName) {
      return res.status(400).json({ success: false, message: "User ID required ❌" });
    }

    const user = await User.findOne({ userName });
    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }
    if (!/^\d{10}$/.test(user.mobileNumber || "")) {
      return res.status(400).json({
        success: false,
        message: "Registered mobile number not available ❌",
      });
    }

    const lastOtp = await Otp.findOne({ userId: user._id });
    if (lastOtp && Date.now() - lastOtp.sentAt.getTime() < OTP_RESEND_MS) {
      return res.status(429).json({
        success: false,
        message: "Please wait 30 seconds before requesting a new OTP ❌",
      });
    }

    const otp = isSmsLive() ? String(crypto.randomInt(100000, 1000000)) : "111111";
    const now = Date.now();
    await Otp.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          otpHash: hashOtp(otp),
          attempts: 0,
          sentAt: new Date(now),
          expiresAt: new Date(now + OTP_EXPIRY_MS),
        },
      },
      { upsert: true }
    );

    const sent = await sendSms(user.mobileNumber, "RESET_OTP", { otp });
    if (!sent) {
      await Otp.deleteOne({ userId: user._id });
      return res.status(502).json({ success: false, message: "OTP could not be sent. Please try again ❌" });
    }

    return res.status(200).json({
      success: true,
      message: "OTP Sent Successfully ✅",
      mobile: `******${user.mobileNumber.slice(-4)}`,
      oldPasswordRequired: isOldPasswordRequired(),
      ...(isSmsLive() ? {} : { dummyOtp: otp }),
    });

  } catch (error) {
    console.log("Send Reset OTP Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};


// 🆕 RESET PASSWORD — OTP + old password + new password
exports.resetPassword = async (req, res) => {
  try {
    const { otp, oldPassword, newPassword, confirmPassword } = req.body || {};
    const userName = String(req.body?.userName || "").trim().toLowerCase();
    const oldRequired = isOldPasswordRequired();

    if (!userName || !otp || !newPassword || !confirmPassword || (oldRequired && !oldPassword)) {
      return res.status(400).json({ success: false, message: "All fields required ❌" });
    }
    if (typeof newPassword !== "string" || newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirm password do not match ❌",
      });
    }

    const user = await User.findOne({ userName });
    if (!user) {
      return res.status(404).json({ success: false, message: "User Not Found ❌" });
    }

    // प्रत्येक प्रयत्न मोजला जातो (जास्तीत जास्त 5)
    const record = await Otp.findOneAndUpdate(
      { userId: user._id, expiresAt: { $gt: new Date() }, attempts: { $lt: OTP_MAX_ATTEMPTS } },
      { $inc: { attempts: 1 } }
    );
    if (!record) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP ❌",
      });
    }
    if (record.otpHash !== hashOtp(otp)) {
      return res.status(400).json({ success: false, message: "Invalid OTP ❌" });
    }
    if (oldRequired && !(await comparePassword(oldPassword, user.password))) {
      return res.status(401).json({ success: false, message: "Old password is incorrect ❌" });
    }
    if (await comparePassword(newPassword, user.password)) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from old password ❌",
      });
    }

    await User.updateOne(
      { _id: user._id },
      { $set: { password: await hashPassword(newPassword), passwordChangedAt: new Date() } }
    );
    await Otp.deleteOne({ userId: user._id });

    return res.status(200).json({ success: true, message: "Password Reset Successfully ✅" });

  } catch (error) {
    console.log("Reset Password Error:", error);
    return res.status(500).json({ success: false, message: "Server Error ❌" });
  }
};
