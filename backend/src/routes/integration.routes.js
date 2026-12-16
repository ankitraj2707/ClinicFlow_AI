const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const integrationController = require("../controllers/integration.controller");

router.use(authenticate);

router.get("/", integrationController.listIntegrations);
router.patch(
  "/clinic/settings",
  authorizeRoles("super_admin", "clinic_admin"),
  integrationController.updateClinicAndSettings,
);
router.patch(
  "/:provider",
  authorizeRoles("super_admin", "clinic_admin"),
  integrationController.updateIntegration,
);

module.exports = router;
