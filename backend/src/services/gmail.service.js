const { google } = require("googleapis");
const config = require("../config/env");
const { supabaseAdmin } = require("../config/supabase");

const sendEmail = async ({
  clinicId,
  to,
  subject,
  textBody,
  attachmentBuffer = null,
  attachmentFilename = "report.pdf",
}) => {
  const { data: integration } = await supabaseAdmin
    .from("integrations")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("provider", "gmail")
    .maybeSingle();

  const clientId = integration?.config?.client_id || config.google.clientId;
  const clientSecret =
    integration?.config?.client_secret || config.google.clientSecret;
  const refreshToken =
    integration?.config?.refresh_token || config.google.refreshToken;
  const senderEmail =
    integration?.config?.sender_email ||
    config.google.senderEmail ||
    "noreply@clinicflow.ai";

  let status = "simulated";
  let isSimulated = true;
  let providerId = `sim_gmail_${Date.now()}`;
  let errorMessage = null;

  if (clientId && clientSecret && refreshToken) {
    isSimulated = false;
    try {
      const oauth2Client = new google.auth.OAuth2(
        clientId,
        clientSecret,
        config.google.redirectUri,
      );
      oauth2Client.setCredentials({ refresh_token: refreshToken });
      const gmail = google.gmail({ version: "v1", auth: oauth2Client });

      const boundary = "clinicflow_boundary_2026";
      let rawLines = [
        `From: ClinicFlow AI <${senderEmail}>`,
        `To: ${to}`,
        `Subject: ${subject}`,
        "MIME-Version: 1.0",
        `Content-Type: multipart/mixed; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        'Content-Type: text/plain; charset="UTF-8"',
        "",
        textBody,
      ];

      if (attachmentBuffer) {
        rawLines.push(
          `--${boundary}`,
          `Content-Type: application/pdf; name="${attachmentFilename}"`,
          "Content-Transfer-Encoding: base64",
          `Content-Disposition: attachment; filename="${attachmentFilename}"`,
          "",
          attachmentBuffer.toString("base64"),
        );
      }

      rawLines.push(`--${boundary}--`);
      const encodedMessage = Buffer.from(rawLines.join("\r\n"))
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      const res = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: encodedMessage },
      });

      status = "sent";
      providerId = res.data.id;
    } catch (err) {
      status = "failed";
      errorMessage = err.message;
    }
  }

  await supabaseAdmin.from("notification_logs").insert({
    clinic_id: clinicId,
    channel: "email",
    recipient: to,
    message_body: `[Subject: ${subject}] ${textBody}`,
    status,
    provider_message_id: providerId,
    error_message: errorMessage,
    is_simulated: isSimulated,
    sent_at:
      status === "sent" || status === "simulated"
        ? new Date().toISOString()
        : null,
  });

  return {
    success: status === "sent" || status === "simulated",
    status,
    is_simulated: isSimulated,
    provider_message_id: providerId,
    error_message: errorMessage,
  };
};

module.exports = { sendEmail };
