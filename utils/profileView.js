// 🆕 Payment नसेल तर फक्त photo, name, qualification, age दिसतात. बाकी payment नंतर.

const calcAge = (dob) => {
  const date = dob ? new Date(dob) : null;
  if (!date || isNaN(date)) return null;
  return Math.floor((new Date() - date) / 31557600000);
};

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const displayName = (u) =>
  u.firstName && u.lastName
    ? `${capitalize(u.firstName)} ${capitalize(u.lastName)}`
    : u.fullName || u.userName || "User";

// Payment नसलेल्या user ला जाणारी profile (dob पाठवत नाही, फक्त age)
const limitedProfile = (u) => ({
  _id:       u._id,
  fullName:  displayName(u),
  age:       calcAge(u.dob),
  photos:    u.photos?.length ? [u.photos[0]] : [],
  education: u.education || "",
});

// Shortlist / Interests / Chat card साठी
const cardProfile = (u, isPaid) => ({
  id:        String(u._id),
  name:      displayName(u),
  age:       calcAge(u.dob),
  photo:     u.photos?.[0] || null,
  education: u.education || "",
  ...(isPaid && {
    height: u.height || "",
    city:   u.currentCity || "",
    caste:  u.caste === "Other" || u.caste === "इतर" ? u.customCaste || "Other" : u.caste || "",
  }),
});

module.exports = { limitedProfile, cardProfile };
