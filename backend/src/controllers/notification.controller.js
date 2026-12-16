const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { sendWhatsAppMessage } = require("../services/whatsapp.service");

// GET /api/notifications
const listNotifications = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("notification_logs")
      .select("*, patients(id, full_name, patient_code)")
      .eq("clinic_id", req.clinicId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

// GET /api/notifications/templates
const listTemplates = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("message_templates")
      .select("*")
      .eq("clinic_id", req.clinicId)
      .order("created_at", { ascending: true });

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/notifications/templates/:id
const updateTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("message_templates")
      .update(req.body)
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .select()
      .single();

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, data, "Template updated");
  } catch (err) {
    next(err);
  }
};

// POST /api/notifications/send
const sendCustomNotification = async (req, res, next) => {
  try {
    const { patient_id, recipient_phone, message } = req.body;
    if (!recipient_phone || !message) {
      return sendError(res, "recipient_phone and message are required", 400);
    }

    const result = await sendWhatsAppMessage({
      clinicId: req.clinicId,
      patientId: patient_id || null,
      recipientPhone: recipient_phone,
      customMessage: message,
    });

    return sendSuccess(res, result, "WhatsApp message processed");
  } catch (err) {
    next(err);
  }
};

// POST /api/notifications/:id/retry
const retryNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: log } = await supabaseAdmin
      .from("notification_logs")
      .select("*")
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .single();

    if (!log) return sendError(res, "Notification log not found", 404);

    const result = await sendWhatsAppMessage({
      clinicId: req.clinicId,
      patientId: log.patient_id,
      appointmentId: log.appointment_id,
      recipientPhone: log.recipient,
      customMessage: log.message_body,
    });

    await supabaseAdmin
      .from("notification_logs")
      .update({ retry_count: (log.retry_count || 0) + 1 })
      .eq("id", id);

    return sendSuccess(res, result, "Retry attempt completed");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listNotifications,
  listTemplates,
  updateTemplate,
  sendCustomNotification,
  retryNotification,
};
