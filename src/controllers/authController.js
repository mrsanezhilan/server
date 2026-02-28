const User = require("../models/User");
const Staff = require("../models/Staff");
const LoginLog = require("../models/LoginLog");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


/// ================= REGISTER =================
exports.register = async (req, res) => {
  try {
    let { name, email, password, role, vehicleNo } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "All required fields missing",
      });
    }

    email = email.toLowerCase();

    const exist = await User.findOne({ email });
    if (exist) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email,
      password: hash,
      role,
    };

    if (role === "user") {
      if (!vehicleNo) {
        return res.status(400).json({
          success: false,
          message: "Vehicle number required",
        });
      }
      userData.vehicleNo = vehicleNo;
    }

    const user = await User.create(userData);

    res.status(201).json({
      success: true,
      message: "Registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// ================= LOGIN =================
exports.login = async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password required",
      });
    }

    email = email.toLowerCase();

    /// ===== FIND USER =====
    let account = await User.findOne({ email });
    let role = "user";

    /// ===== CHECK STAFF =====
    if (!account) {
      account = await Staff.findOne({ email });
      role = "staff";
    } else {
      role = account.role;
    }

    if (!account) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    /// ===== BLOCK CHECK =====
    if (account.status === false) {
      return res.status(403).json({
        success: false,
        blocked: true,
        message: "This account is blocked. Contact admin.",
      });
    }

    /// ===== PASSWORD =====
    const match = await bcrypt.compare(password, account.password);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    /// ===== JWT =====
    const token = jwt.sign(
      {
        id: account._id,
        role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    /// ===== SAVE LOGIN SESSION =====
    const loginLog = await LoginLog.create({
      userId: account._id,
      role,
      email: account.email,
      ipAddress: req.ip,
      device: req.headers["user-agent"],
      loginTime: new Date(),
      isActive: true,
    });

    /// ===== SAFE USER DATA =====
    const userData = {
      id: account._id,
      name: account.name,
      email: account.email,
      role,
      sessionId: loginLog._id,
    };

    res.json({
      success: true,
      token,
      user: userData,
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


/// ================= LOGOUT =================
exports.logout = async (req, res) => {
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

    /// ===== UPDATE LOGOUT =====
    session.logoutTime = new Date();
    session.isActive = false;

    await session.save();

    res.json({
      success: true,
      message: "Logged out successfully",
    });

  } catch (err) {
    console.error("LOGOUT ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};