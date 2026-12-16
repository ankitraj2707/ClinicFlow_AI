const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const { validateBody } = require("../middleware/validate.middleware");
const {
  createPatientSchema,
  updatePatientSchema,
  createMedicalRecordSchema,
  createPrescriptionSchema,
} = require("../validators/patient.validator");
const patientController = require("../controllers/patient.controller");

router.use(authenticate);

router.get("/", patientController.listPatients);
router.get("/:id", patientController.getPatientById);
router.post(
  "/",
  validateBody(createPatientSchema),
  patientController.createPatient,
);
router.patch(
  "/:id",
  validateBody(updatePatientSchema),
  patientController.updatePatient,
);
router.delete(
  "/:id",
  authorizeRoles("super_admin", "clinic_admin"),
  patientController.deletePatient,
);

router.post(
  "/:id/medical-records",
  authorizeRoles("super_admin", "clinic_admin", "doctor"),
  validateBody(createMedicalRecordSchema),
  patientController.addMedicalRecord,
);

router.post(
  "/:id/prescriptions",
  authorizeRoles("super_admin", "clinic_admin", "doctor"),
  validateBody(createPrescriptionSchema),
  patientController.addPrescription,
);

module.exports = router;
