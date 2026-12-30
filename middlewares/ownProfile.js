// 🆕 फक्त स्वतःच्याच account वर (:id). auth middleware नंतर वापरा.
const ownProfile = (req, res, next) => {
  if (req.params.id !== String(req.user.id)) {
    return res.status(403).json({ success: false, message: "Not allowed ❌" });
  }
  next();
};

module.exports = ownProfile;
