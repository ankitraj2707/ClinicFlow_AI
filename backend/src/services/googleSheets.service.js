const { google } = require("googleapis");
const config = require("../config/env");
const { supabaseAdmin } = require("../config/supabase");

const appendRowToSheet = async ({
  clinicId,
  sheetName = "Patients",
  rowValues = [],
}) => {
  const { data: integration } = await supabaseAdmin
    .from("integrations")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("provider", "google_sheets")
    .maybeSingle();

  const clientId = integration?.config?.client_id || config.google.clientId;
  const clientSecret =
    integration?.config?.client_secret || config.google.clientSecret;
  const refreshToken =
    integration?.config?.refresh_token || config.google.refreshToken;
  const spreadsheetId =
    integration?.config?.spreadsheet_id || config.google.spreadsheetId;

  if (!clientId || !clientSecret || !refreshToken || !spreadsheetId) {
    return {
      success: true,
      is_simulated: true,
      message: `Simulated appending row to Google Sheet "${sheetName}"`,
      row: rowValues,
    };
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      config.google.redirectUri,
    );
    oauth2Client.setCredentials({ refresh_token: refreshToken });
    const sheets = google.sheets({ version: "v4", auth: oauth2Client });

    const response = await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${sheetName}!A1`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [rowValues],
      },
    });

    return {
      success: true,
      is_simulated: false,
      updatedRange: response.data.updates?.updatedRange,
    };
  } catch (err) {
    return {
      success: false,
      is_simulated: false,
      error: err.message,
    };
  }
};

module.exports = { appendRowToSheet };
