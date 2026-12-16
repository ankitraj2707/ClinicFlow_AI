const Joi = require("joi");

const createPatientSchema = Joi.object({
  full_name: Joi.string().min(2).max(120).required(),
  age: Joi.number().integer().min(0).max(150).optional().allow(null),
  gender: Joi.string()
    .valid("Male", "Female", "Other", "Prefer not to say")
    .default("Other"),
  phone: Joi.string().min(7).max(20).required(),
  email: Joi.string().email().optional().allow("", null),
  address: Joi.string().max(300).optional().allow("", null),
  blood_group: Joi.string().max(10).optional().allow("", null),
  medical_history: Joi.string().max(2000).optional().allow("", null),
  allergies: Joi.string().max(1000).optional().allow("", null),
  notes: Joi.string().max(2000).optional().allow("", null),
  registration_date: Joi.string().isoDate().optional(),
});

const updatePatientSchema = createPatientSchema.fork(
  ["full_name", "phone"],
  (schema) => schema.optional(),
);

const createMedicalRecordSchema = Joi.object({
  doctor_id: Joi.string().uuid().optional().allow(null),
  appointment_id: Joi.string().uuid().optional().allow(null),
  visit_date: Joi.string().isoDate().optional(),
  chief_complaint: Joi.string().min(2).max(500).required(),
  vitals: Joi.object().optional(),
  diagnosis: Joi.string().max(1000).optional().allow("", null),
  treatment_plan: Joi.string().max(2000).optional().allow("", null),
  clinical_notes: Joi.string().max(2000).optional().allow("", null),
  follow_up_date: Joi.string().isoDate().optional().allow("", null),
});

const createPrescriptionSchema = Joi.object({
  doctor_id: Joi.string().uuid().optional().allow(null),
  appointment_id: Joi.string().uuid().optional().allow(null),
  medications: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        dosage: Joi.string().required(),
        frequency: Joi.string().required(),
        duration: Joi.string().required(),
      }),
    )
    .min(1)
    .required(),
  instructions: Joi.string().max(1000).optional().allow("", null),
  issued_date: Joi.string().isoDate().optional(),
});

module.exports = {
  createPatientSchema,
  updatePatientSchema,
  createMedicalRecordSchema,
  createPrescriptionSchema,
};
