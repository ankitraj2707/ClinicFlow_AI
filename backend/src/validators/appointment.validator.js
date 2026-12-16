const Joi = require("joi");

const createAppointmentSchema = Joi.object({
  patient_id: Joi.string().uuid().required(),
  doctor_id: Joi.string().uuid().required(),
  appointment_date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .required(),
  start_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .required(),
  end_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .required(),
  status: Joi.string()
    .valid("pending", "confirmed", "completed", "cancelled", "no_show")
    .default("pending"),
  reason: Joi.string().max(500).optional().allow("", null),
  notes: Joi.string().max(1000).optional().allow("", null),
});

const updateAppointmentSchema = Joi.object({
  doctor_id: Joi.string().uuid().optional(),
  appointment_date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  start_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .optional(),
  end_time: Joi.string()
    .pattern(/^\d{2}:\d{2}(:\d{2})?$/)
    .optional(),
  status: Joi.string()
    .valid("pending", "confirmed", "completed", "cancelled", "no_show")
    .optional(),
  reason: Joi.string().max(500).optional().allow("", null),
  notes: Joi.string().max(1000).optional().allow("", null),
});

module.exports = { createAppointmentSchema, updateAppointmentSchema };
