const LoginLog = require("../../models/LoginLog");


/// =================================================
/// STEP 1 – ALL LOGIN LOGS (pagination + search)
/// =================================================
exports.getAllLoginLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "" } = req.query;

    const query = search
      ? { email: { $regex: search, $options: "i" } }
      : {};

    const logs = await LoginLog.find(query)
      .sort({ loginTime: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await LoginLog.countDocuments(query);

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      logs,
    });
  } catch (err) {
    console.error("GET LOGIN LOG ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// =================================================
/// STEP 2 – ACTIVE SESSIONS
/// =================================================
exports.getActiveSessions = async (req, res) => {
  try {
    const sessions = await LoginLog.find({ isActive: true })
      .sort({ loginTime: -1 });

    res.json({
      success: true,
      count: sessions.length,
      sessions,
    });
  } catch (err) {
    console.error("ACTIVE SESSION ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// =================================================
/// STEP 3 – USER LOGIN HISTORY
/// =================================================
exports.getUserHistory = async (req, res) => {
  try {
    const { userId } = req.params;

    const logs = await LoginLog.find({ userId })
      .sort({ loginTime: -1 });

    res.json({
      success: true,
      logs,
    });
  } catch (err) {
    console.error("USER HISTORY ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// =================================================
/// STEP 4 – FORCE LOGOUT (realtime + instant UI)
/// =================================================
exports.forceLogout = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "Session ID required",
      });
    }

    const session = await LoginLog.findById(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found",
      });
    }

    if (!session.isActive) {
      return res.json({ success: true });
    }

    session.isActive = false;
    session.logoutTime = new Date();

    await session.save();

    /// 🔥 REALTIME UPDATE
    const io = req.app.get("io");
    if (io) {
      io.emit("forceLogout", {
        sessionId,
        email: session.email,
      });
    }

    res.json({
      success: true,
      message: "User logged out instantly",
    });
  } catch (err) {
    console.error("FORCE LOGOUT ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// =================================================
/// STEP 5 – FILTER BY ROLE
/// =================================================
exports.filterByRole = async (req, res) => {
  try {
    const { role } = req.query;

    const logs = await LoginLog.find({ role })
      .sort({ loginTime: -1 });

    res.json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (err) {
    console.error("FILTER ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// =================================================
/// BONUS – SUSPICIOUS LOGIN
/// =================================================
exports.getSuspicious = async (req, res) => {
  try {
    const logs = await LoginLog.find({ suspicious: true })
      .sort({ loginTime: -1 });

    res.json({
      success: true,
      logs,
    });
  } catch (err) {
    console.error("SUSPICIOUS ERROR:", err);
    res.status(500).json({
      success: false,
    });
  }
};


/// =================================================
/// BONUS – ANALYTICS (dashboard ready)
/// =================================================
exports.analytics = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daily = await LoginLog.countDocuments({
      loginTime: { $gte: today },
    });

    const active = await LoginLog.countDocuments({
      isActive: true,
    });

    const suspicious = await LoginLog.countDocuments({
      suspicious: true,
    });

    res.json({
      success: true,
      daily,
      active,
      suspicious,
    });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};