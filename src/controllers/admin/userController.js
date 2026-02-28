const User = require("../../models/User");
const Staff = require("../../models/Staff");
const AuditLog = require("../../models/AuditLog");
const mongoose = require("mongoose");


/// =====================================================
/// ✅ GET ALL ACCOUNTS (USER + STAFF)
/// =====================================================
exports.getAccounts = async (req, res) => {
  try {
    /// 🔐 ADMIN ONLY
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { page = 1, limit = 10, search = "", status } = req.query;

    const skip = (page - 1) * limit;

    /// 🔎 COMMON FILTER
    const filter = {
      name: { $regex: search, $options: "i" },
    };

    if (status !== undefined) {
      filter.status = status === "true";
    }

    /// ================= USERS =================
    const users = await User.find({
      ...filter,
      role: { $ne: "admin" },
    }).select("-password");

    /// ================= STAFF =================
    const staff = await Staff.find(filter).select("-password");

    /// ================= MERGE =================
    let accounts = [
      ...users.map((u) => ({
        ...u.toObject(),
        role: u.role,
      })),
      ...staff.map((s) => ({
        ...s.toObject(),
        role: "staff",
      })),
    ];

    /// ================= SORT =================
    accounts.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    /// ================= PAGINATION =================
    const total = accounts.length;
    const paginated = accounts.slice(skip, skip + Number(limit));

    res.json({
      accounts: paginated,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("GET ACCOUNTS ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
};


/// =====================================================
/// ✅ GET SINGLE ACCOUNT
/// =====================================================
exports.getAccountById = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid ID" });
    }

    let account = await User.findById(id).select("-password");

    if (!account) {
      account = await Staff.findById(id).select("-password");
    }

    if (!account) {
      return res.status(404).json({ msg: "Account not found" });
    }

    res.json(account);
  } catch (err) {
    console.error("GET ACCOUNT ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
};


/// =====================================================
/// ✅ BLOCK ACCOUNT
/// =====================================================
exports.blockAccount = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid ID" });
    }

    /// USER
    let account = await User.findByIdAndUpdate(
      id,
      { status: false },
      { new: true }
    ).select("-password");

    /// STAFF
    if (!account) {
      account = await Staff.findByIdAndUpdate(
        id,
        { status: false },
        { new: true }
      ).select("-password");
    }

    if (!account) {
      return res.status(404).json({ msg: "Account not found" });
    }

    /// AUDIT
    await AuditLog.create({
      adminId: req.user.id,
      action: `Blocked account ${account.email}`,
      targetId: account._id,
    });

    res.json({
      msg: "Account blocked",
      account,
    });
  } catch (err) {
    console.error("BLOCK ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
};


/// =====================================================
/// ✅ UNBLOCK ACCOUNT
/// =====================================================
exports.unblockAccount = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid ID" });
    }

    let account = await User.findByIdAndUpdate(
      id,
      { status: true },
      { new: true }
    ).select("-password");

    if (!account) {
      account = await Staff.findByIdAndUpdate(
        id,
        { status: true },
        { new: true }
      ).select("-password");
    }

    if (!account) {
      return res.status(404).json({ msg: "Account not found" });
    }

    await AuditLog.create({
      adminId: req.user.id,
      action: `Unblocked account ${account.email}`,
      targetId: account._id,
    });

    res.json({
      msg: "Account unblocked",
      account,
    });
  } catch (err) {
    console.error("UNBLOCK ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
};


/// =====================================================
/// ✅ DELETE ACCOUNT
/// =====================================================
exports.deleteAccount = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access denied" });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ msg: "Invalid ID" });
    }

    let account = await User.findByIdAndDelete(id);

    if (!account) {
      account = await Staff.findByIdAndDelete(id);
    }

    if (!account) {
      return res.status(404).json({ msg: "Account not found" });
    }

    await AuditLog.create({
      adminId: req.user.id,
      action: `Deleted account ${account.email}`,
      targetId: account._id,
    });

    res.json({ msg: "Account deleted" });
  } catch (err) {
    console.error("DELETE ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
};