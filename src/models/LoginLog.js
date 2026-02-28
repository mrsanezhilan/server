const mongoose = require("mongoose");

const loginLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    role: {
      type: String,
      enum: ["admin", "staff", "user"],
      required: true,
    },

    email: String,

    loginTime: {
      type: Date,
      default: Date.now,
    },

    logoutTime: Date,

    isActive: {
      type: Boolean,
      default: true,
    },

    ipAddress: String,
    device: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("LoginLog", loginLogSchema);