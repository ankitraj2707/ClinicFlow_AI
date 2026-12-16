const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const doctorController = require("../controllers/doctor.controller");

router.use(authenticate);

router.get("/", doctorController.listDoctors);
router.get("/:id/available-slots", doctorController.getDoctorAvailableSlots);
router.post(
  "/",
  authorizeRoles("super_admin", "clinic_admin"),
  doctorController.createDoctor,
);
router.patch(
  "/:id",
  authorizeRoles("super_admin", "clinic_admin"),
  doctorController.updateDoctor,
);
router.delete(
  "/:id",
  authorizeRoles("super_admin", "clinic_admin"),
  doctorController.deleteDoctor,
);

module.exports = router;
