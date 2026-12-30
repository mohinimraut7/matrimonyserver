const mongoose = require("mongoose");

// 🆕 कोणी (senderId) कोणाला (receiverId) interest पाठवला
const interestSchema = new mongoose.Schema(
  {
    senderId:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

interestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });
interestSchema.index({ receiverId: 1 });

module.exports = mongoose.model("Interest", interestSchema);
