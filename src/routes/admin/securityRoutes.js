const router = require("express").Router();
const securityController = require("../../controllers/admin/securityController");

// All logs
router.get("/logs", securityController.getAllLoginLogs);

// Active users
router.get("/active", securityController.getActiveSessions);

// User history
router.get("/history/:userId", securityController.getUserHistory);

// Force logout
router.post("/force-logout", securityController.forceLogout);

// Filter by role
router.get("/filter", securityController.filterByRole);

module.exports = router;