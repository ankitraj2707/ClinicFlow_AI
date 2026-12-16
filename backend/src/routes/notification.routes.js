const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const notificationController = require("../controllers/notification.controller");

router.use(authenticate);

router.get("/", notificationController.listNotifications);
router.get("/templates", notificationController.listTemplates);
router.patch(
  "/templates/:id",
  authorizeRoles("super_admin", "clinic_admin"),
  notificationController.updateTemplate,
);
router.post("/send", notificationController.sendCustomNotification);
router.post("/:id/retry", notificationController.retryNotification);

module.exports = router;
