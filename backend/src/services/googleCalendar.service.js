const { google } = require("googleapis");
const config = require("../config/env");
const { supabaseAdmin } = require("../config/supabase");

const getCalendarClient = async (clinicId) => {
  const { data: integration } = await supabaseAdmin
    .from("integrations")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("provider", "google_calendar")
    .maybeSingle();

  const clientId = integration?.config?.client_id || config.google.clientId;
  const clientSecret =
    integration?.config?.client_secret || config.google.clientSecret;
  const refreshToken =
    integration?.config?.refresh_token || config.google.refreshToken;
  const calendarId =
    integration?.config?.calendar_id || config.google.calendarId || "primary";

  if (!clientId || !clientSecret || !refreshToken) {
    return { client: null, calendarId, isSimulated: true };
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    config.google.redirectUri,
  );
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  return {
    client: google.calendar({ version: "v3", auth: oauth2Client }),
    calendarId,
    isSimulated: false,
  };
};

const syncAppointmentToCalendar = async ({
  clinicId,
  appointment,
  patient,
  doctor,
  clinic,
  action = "upsert",
}) => {
  const { client, calendarId, isSimulated } = await getCalendarClient(clinicId);

  if (isSimulated) {
    const simEventId =
      action === "delete"
        ? null
        : appointment.google_calendar_event_id ||
          `sim_gcal_${appointment.id.slice(0, 8)}`;

    await supabaseAdmin
      .from("appointments")
      .update({
        google_calendar_event_id: simEventId,
        calendar_sync_status:
          action === "delete" ? "cancelled_simulated" : "synced_simulated",
      })
      .eq("id", appointment.id);

    return {
      success: true,
      is_simulated: true,
      event_id: simEventId,
      status: action === "delete" ? "cancelled_simulated" : "synced_simulated",
    };
  }

  try {
    const timezone = clinic?.timezone || "Asia/Kolkata";
    const startDateTime = `${appointment.appointment_date}T${appointment.start_time}`;
    const endDateTime = `${appointment.appointment_date}T${appointment.end_time}`;

    if (action === "delete") {
      if (appointment.google_calendar_event_id) {
        await client.events.delete({
          calendarId,
          eventId: appointment.google_calendar_event_id,
        });
      }
      await supabaseAdmin
        .from("appointments")
        .update({ calendar_sync_status: "cancelled" })
        .eq("id", appointment.id);

      return { success: true, is_simulated: false, status: "cancelled" };
    }

    const eventBody = {
      summary: `Clinic Appointment: ${patient.full_name} with Dr. ${doctor.full_name}`,
      description: `Patient Phone: ${patient.phone}\nReason: ${appointment.reason || "Consultation"}\nStatus: ${appointment.status}`,
      start: { dateTime: startDateTime, timeZone: timezone },
      end: { dateTime: endDateTime, timeZone: timezone },
    };

    let eventResponse;
    if (
      appointment.google_calendar_event_id &&
      !appointment.google_calendar_event_id.startsWith("sim_")
    ) {
      eventResponse = await client.events.update({
        calendarId,
        eventId: appointment.google_calendar_event_id,
        requestBody: eventBody,
      });
    } else {
      eventResponse = await client.events.insert({
        calendarId,
        requestBody: eventBody,
      });
    }

    const eventId = eventResponse.data.id;
    await supabaseAdmin
      .from("appointments")
      .update({
        google_calendar_event_id: eventId,
        calendar_sync_status: "synced",
      })
      .eq("id", appointment.id);

    return {
      success: true,
      is_simulated: false,
      event_id: eventId,
      status: "synced",
    };
  } catch (err) {
    await supabaseAdmin
      .from("appointments")
      .update({ calendar_sync_status: "sync_failed" })
      .eq("id", appointment.id);

    return { success: false, is_simulated: false, error: err.message };
  }
};

module.exports = { syncAppointmentToCalendar };
