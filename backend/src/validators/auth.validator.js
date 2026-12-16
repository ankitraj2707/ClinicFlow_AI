const Joi = require("joi");

const registerAdminSchema = Joi.object({
  full_name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(72).required(),
  phone: Joi.string().min(7).max(20).optional().allow("", null),
  clinic_name: Joi.string().min(2).max(120).required(),
  clinic_phone: Joi.string().min(7).max(20).optional().allow("", null),
  clinic_address: Joi.string().max(255).optional().allow("", null),
  clinic_city: Joi.string().max(100).optional().allow("", null),
  clinic_state: Joi.string().max(100).optional().allow("", null),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetPasswordSchema = Joi.object({
  access_token: Joi.string().required(),
  new_password: Joi.string().min(8).max(72).required(),
});

const inviteStaffSchema = Joi.object({
  full_name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(72).required(),
  phone: Joi.string().min(7).max(20).optional().allow("", null),
  role: Joi.string().valid("clinic_admin", "doctor", "receptionist").required(),
  specialization: Joi.string().when("role", {
    is: "doctor",
    then: Joi.string().min(2).required(),
    otherwise: Joi.string().optional().allow("", null),
  }),
  consultation_fee: Joi.number().min(0).optional(),
});

const updateProfileSchema = Joi.object({
  full_name: Joi.string().min(2).max(100).optional(),
  phone: Joi.string().min(7).max(20).optional().allow("", null),
});

module.exports = {
  registerAdminSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  inviteStaffSchema,
  updateProfileSchema,
};
