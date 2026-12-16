const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { validateBody } = require("../middleware/validate.middleware");
const {
  createAppointmentSchema,
  updateAppointmentSchema,
} = require("../validators/appointment.validator");
const appointmentController = require("../controllers/appointment.controller");

router.use(authenticate);

router.get("/", appointmentController.listAppointments);
router.post(
  "/",
  validateBody(createAppointmentSchema),
  appointmentController.createAppointment,
);
router.patch(
  "/:id",
  validateBody(updateAppointmentSchema),
  appointmentController.updateAppointment,
);
router.post("/:id/remind", appointmentController.sendManualReminder);

module.exports = router;
