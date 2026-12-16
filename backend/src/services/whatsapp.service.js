const axios = require("axios");
const config = require("../config/env");
const { supabaseAdmin } = require("../config/supabase");

const renderTemplate = (templateBody, variables = {}) => {
  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return variables[key] !== undefined && variables[key] !== null
      ? String(variables[key])
      : "";
  });
};

const normalizePhone = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`; // Default India country code if 10 digits
  return digits;
};

const sendWhatsAppMessage = async ({
  clinicId,
  patientId = null,
  appointmentId = null,
  templateSlug = null,
  recipientPhone,
  customMessage = null,
  variables = {},
}) => {
  let messageBody = customMessage;
  let templateId = null;

  // 1. Resolve template if slug provided
  if (templateSlug) {
    const { data: template } = await supabaseAdmin
      .from("message_templates")
      .select("*")
      .eq("clinic_id", clinicId)
      .eq("slug", templateSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (template) {
      templateId = template.id;
      messageBody = renderTemplate(template.body, variables);
    }
  }

  if (!messageBody) {
    messageBody = `Notification from ClinicFlow AI: ${JSON.stringify(variables)}`;
  }

  // 2. Check clinic integration settings or env fallback
  const { data: integration } = await supabaseAdmin
    .from("integrations")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("provider", "whatsapp")
    .maybeSingle();

  const phoneNumberId =
    integration?.config?.phone_number_id || config.whatsapp.phoneNumberId;
  const accessToken =
    integration?.config?.access_token || config.whatsapp.accessToken;
  const formattedPhone = normalizePhone(recipientPhone);

  let status = "queued";
  let providerMessageId = null;
  let errorMessage = null;
  let isSimulated = false;

  // 3. Execute live WhatsApp Cloud API call or Development Simulation Mode
  if (!phoneNumberId || !accessToken) {
    isSimulated = true;
    status = "simulated";
    providerMessageId = `sim_wamid_${Date.now()}`;
  } else {
    try {
      const url = `https://graph.facebook.com/${config.whatsapp.apiVersion}/${phoneNumberId}/messages`;
      const response = await axios.post(
        url,
        {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: formattedPhone,
          type: "text",
          text: { body: messageBody },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        },
      );

      status = "sent";
      providerMessageId = response.data?.messages?.[0]?.id || null;
    } catch (err) {
      status = "failed";
      errorMessage = err.response?.data?.error?.message || err.message;
    }
  }

  // 4. Persist log in notification_logs
  const { data: logEntry } = await supabaseAdmin
    .from("notification_logs")
    .insert({
      clinic_id: clinicId,
      patient_id: patientId,
      appointment_id: appointmentId,
      template_id: templateId,
      channel: "whatsapp",
      recipient: formattedPhone || recipientPhone,
      message_body: messageBody,
      status,
      provider_message_id: providerMessageId,
      error_message: errorMessage,
      is_simulated: isSimulated,
      sent_at:
        status === "sent" || status === "simulated"
          ? new Date().toISOString()
          : null,
    })
    .select()
    .single();

  return {
    success: status === "sent" || status === "simulated",
    status,
    is_simulated: isSimulated,
    provider_message_id: providerMessageId,
    error_message: errorMessage,
    log: logEntry,
  };
};

module.exports = { sendWhatsAppMessage, renderTemplate };
