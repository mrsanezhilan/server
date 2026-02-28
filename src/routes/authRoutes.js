const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

/// ================= AUTH =================
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/logout", authController.logout); // 🔥 add logout route

module.exports = router;