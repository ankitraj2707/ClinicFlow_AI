const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const automationController = require("../controllers/automation.controller");

// Public inbound webhook protected by X-N8N-Secret header
router.post("/n8n/webhook", automationController.handleInboundN8nWebhook);

router.use(authenticate);
router.get("/", automationController.listWorkflows);
router.patch(
  "/:id",
  authorizeRoles("super_admin", "clinic_admin"),
  automationController.updateWorkflow,
);
router.post(
  "/:id/test",
  authorizeRoles("super_admin", "clinic_admin"),
  automationController.testWorkflow,
);

module.exports = router;
