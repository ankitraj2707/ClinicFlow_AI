const express = require("express");
const router = express.Router();
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/rbac.middleware");
const { validateBody } = require("../middleware/validate.middleware");
const {
  createPaymentSchema,
  updatePaymentSchema,
} = require("../validators/payment.validator");
const paymentController = require("../controllers/payment.controller");

router.use(authenticate);

router.get("/", paymentController.listPayments);
router.post(
  "/",
  authorizeRoles("super_admin", "clinic_admin", "receptionist"),
  validateBody(createPaymentSchema),
  paymentController.createPayment,
);
router.patch(
  "/:id",
  authorizeRoles("super_admin", "clinic_admin", "receptionist"),
  validateBody(updatePaymentSchema),
  paymentController.updatePayment,
);
router.post("/:id/remind", paymentController.sendPaymentReminder);

module.exports = router;
