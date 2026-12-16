const dotenv = require("dotenv");
dotenv.config();

const requiredEnvVars = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`[FATAL] Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

module.exports = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || null,
  },
  whatsapp: {
    apiVersion: process.env.WHATSAPP_API_VERSION || "v20.0",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || null,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || null,
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || null,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || null,
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      "http://localhost:5000/api/integrations/google/callback",
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN || null,
    calendarId: process.env.GOOGLE_CALENDAR_ID || "primary",
    spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || null,
    senderEmail: process.env.GMAIL_SENDER_EMAIL || null,
  },
  n8n: {
    webhookSecret: process.env.N8N_WEBHOOK_SECRET || "clinicflow-n8n-secret",
  },
};
