const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.routes");
const dashboardRoutes = require("./dashboard.routes");
const patientRoutes = require("./patient.routes");
const doctorRoutes = require("./doctor.routes");
const appointmentRoutes = require("./appointment.routes");
const paymentRoutes = require("./payment.routes");
const reportRoutes = require("./report.routes");
const notificationRoutes = require("./notification.routes");
const automationRoutes = require("./automation.routes");
const integrationRoutes = require("./integration.routes");
const aiRoutes = require("./ai.routes");

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "ClinicFlow AI API",
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/patients", patientRoutes);
router.use("/doctors", doctorRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/payments", paymentRoutes);
router.use("/reports", reportRoutes);
router.use("/notifications", notificationRoutes);
router.use("/automations", automationRoutes);
router.use("/integrations", integrationRoutes);
router.use("/ai", aiRoutes);

module.exports = router;
