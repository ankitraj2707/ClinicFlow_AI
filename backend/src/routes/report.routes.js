const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const reportController = require("../controllers/report.controller");

router.use(authenticate);

router.get("/", reportController.getReport);
router.get("/export/csv", reportController.exportReportCSV);
router.get("/export/pdf", reportController.exportReportPDF);
router.post(
  "/email",
  authorizeRoles("super_admin", "clinic_admin"),
  reportController.emailReportToAdmin,
);

module.exports = router;
