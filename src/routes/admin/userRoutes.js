const express = require("express");
const router = express.Router();

const auth = require("../../middleware/authMiddleware");
const ctrl = require("../../controllers/admin/userController");

router.get("/", auth, ctrl.getAccounts);
router.get("/:id", auth, ctrl.getAccountById);
router.patch("/block/:id", auth, ctrl.blockAccount);
router.patch("/unblock/:id", auth, ctrl.unblockAccount);
router.delete("/:id", auth, ctrl.deleteAccount);

module.exports = router;