const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const { validateBody } = require("../middleware/validate.middleware");
const { authLimiter } = require("../middleware/rateLimit.middleware");
const {
  registerAdminSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  inviteStaffSchema,
  updateProfileSchema,
} = require("../validators/auth.validator");

router.post(
  "/register",
  authLimiter,
  validateBody(registerAdminSchema),
  authController.registerAdmin,
);
router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login,
);
router.post(
  "/forgot-password",
  authLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);
router.post(
  "/reset-password",
  authLimiter,
  validateBody(resetPasswordSchema),
  authController.resetPassword,
);

router.get("/me", authenticate, authController.getCurrentUser);
router.patch(
  "/profile",
  authenticate,
  validateBody(updateProfileSchema),
  authController.updateProfile,
);

router.get(
  "/staff",
  authenticate,
  authorizeRoles("super_admin", "clinic_admin"),
  authController.listStaffMembers,
);
router.post(
  "/staff",
  authenticate,
  authorizeRoles("super_admin", "clinic_admin"),
  validateBody(inviteStaffSchema),
  authController.createStaffMember,
);

module.exports = router;
