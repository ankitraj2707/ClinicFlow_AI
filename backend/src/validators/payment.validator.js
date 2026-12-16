const Joi = require("joi");

const createPaymentSchema = Joi.object({
  patient_id: Joi.string().uuid().required(),
  appointment_id: Joi.string().uuid().optional().allow(null),
  doctor_id: Joi.string().uuid().optional().allow(null),
  amount: Joi.number().min(0).required(),
  paid_amount: Joi.number().min(0).default(0),
  status: Joi.string()
    .valid("paid", "pending", "partially_paid", "refunded")
    .optional(),
  payment_method: Joi.string()
    .valid("cash", "upi", "card", "bank_transfer", "other")
    .default("cash"),
  transaction_reference: Joi.string().max(120).optional().allow("", null),
  notes: Joi.string().max(500).optional().allow("", null),
});

const updatePaymentSchema = Joi.object({
  paid_amount: Joi.number().min(0).optional(),
  status: Joi.string()
    .valid("paid", "pending", "partially_paid", "refunded")
    .optional(),
  payment_method: Joi.string()
    .valid("cash", "upi", "card", "bank_transfer", "other")
    .optional(),
  transaction_reference: Joi.string().max(120).optional().allow("", null),
  notes: Joi.string().max(500).optional().allow("", null),
});

module.exports = { createPaymentSchema, updatePaymentSchema };
