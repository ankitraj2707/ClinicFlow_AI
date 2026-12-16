const axios = require("axios");
const { supabaseAdmin } = require("../config/supabase");
const { sendWhatsAppMessage } = require("./whatsapp.service");
const { syncAppointmentToCalendar } = require("./googleCalendar.service");
const { appendRowToSheet } = require("./googleSheets.service");

const EVENT_TO_WORKFLOW_KEY = {
  "patient.created": "new_patient_registration",
  "appointment.confirmed": "appointment_confirmation",
  "appointment.reminder": "whatsapp_appointment_reminder",
  "appointment.cancelled": "appointment_cancellation",
  "appointment.calendar_sync": "google_calendar_sync",
  "report.daily": "daily_clinic_report",
  "appointment.completed": "patient_follow_up",
  "payment.pending": "payment_reminder",
};

const triggerAutomation = async ({ clinicId, event, payload = {} }) => {
  const startTime = Date.now();
  const workflowKey = EVENT_TO_WORKFLOW_KEY[event];

  if (!workflowKey) return null;

  const { data: workflow } = await supabaseAdmin
    .from("automation_workflows")
    .select("*")
    .eq("clinic_id", clinicId)
    .eq("workflow_key", workflowKey)
    .maybeSingle();

  if (!workflow || !workflow.is_active) {
    return { skipped: true, reason: "Workflow disabled or not found" };
  }

  let status = "success";
  let responseData = {};
  let errorMessage = null;

  try {
    // 1. Handle manual "Test" button runs from Automation Center safely
    if (payload.test_run) {
      responseData.test = {
        message: `Test execution succeeded for "${workflow.name}"`,
        event,
        is_simulated: true,
        timestamp: new Date().toISOString(),
      };
    } else {
      // 2. Execute native built-in clinic actions for real lifecycle events
      switch (event) {
        case "patient.created": {
          const { patient, clinic } = payload;
          responseData.sheets = await appendRowToSheet({
            clinicId,
            sheetName: "Patients",
            rowValues: [
              patient.patient_code,
              patient.full_name,
              patient.age || "",
              patient.gender,
              patient.phone,
              patient.email || "",
              patient.registration_date,
            ],
          });
          if (patient.phone) {
            responseData.whatsapp = await sendWhatsAppMessage({
              clinicId,
              patientId: patient.id,
              recipientPhone: patient.phone,
              customMessage: `Welcome to ${clinic?.name || "our clinic"}, ${patient.full_name}! Your Patient ID is ${patient.patient_code}.`,
            });
          }
          break;
        }

        case "appointment.confirmed": {
          const { appointment, patient, doctor, clinic } = payload;
          if (patient?.phone) {
            responseData.whatsapp = await sendWhatsAppMessage({
              clinicId,
              patientId: patient.id,
              appointmentId: appointment.id,
              templateSlug: "appointment_confirmed",
              recipientPhone: patient.phone,
              variables: {
                patient_name: patient.full_name,
                doctor_name: doctor.full_name,
                clinic_name: clinic?.name || "ClinicFlow AI",
                appointment_date: appointment.appointment_date,
                appointment_time: appointment.start_time.slice(0, 5),
              },
            });
          }
          responseData.calendar = await syncAppointmentToCalendar({
            clinicId,
            appointment,
            patient,
            doctor,
            clinic,
            action: "upsert",
          });
          break;
        }

        case "appointment.reminder": {
          const { appointment, patient, doctor, clinic } = payload;
          if (patient?.phone) {
            responseData.whatsapp = await sendWhatsAppMessage({
              clinicId,
              patientId: patient.id,
              appointmentId: appointment.id,
              templateSlug: "appointment_reminder",
              recipientPhone: patient.phone,
              variables: {
                patient_name: patient.full_name,
                doctor_name: doctor.full_name,
                clinic_name: clinic?.name || "ClinicFlow AI",
                appointment_date: appointment.appointment_date,
                appointment_time: appointment.start_time.slice(0, 5),
              },
            });
          }
          break;
        }

        case "appointment.cancelled": {
          const { appointment, patient, doctor, clinic } = payload;
          if (patient?.phone) {
            responseData.whatsapp = await sendWhatsAppMessage({
              clinicId,
              patientId: patient.id,
              appointmentId: appointment.id,
              templateSlug: "appointment_cancelled",
              recipientPhone: patient.phone,
              variables: {
                patient_name: patient.full_name,
                doctor_name: doctor.full_name,
                appointment_date: appointment.appointment_date,
                appointment_time: appointment.start_time.slice(0, 5),
              },
            });
          }
          responseData.calendar = await syncAppointmentToCalendar({
            clinicId,
            appointment,
            patient,
            doctor,
            clinic,
            action: "delete",
          });
          break;
        }

        case "appointment.calendar_sync": {
          const { appointment, patient, doctor, clinic, action } = payload;
          responseData.calendar = await syncAppointmentToCalendar({
            clinicId,
            appointment,
            patient,
            doctor,
            clinic,
            action: action || "upsert",
          });
          break;
        }

        case "appointment.completed": {
          const { appointment, patient, doctor, clinic } = payload;
          if (patient?.phone) {
            responseData.whatsapp = await sendWhatsAppMessage({
              clinicId,
              patientId: patient.id,
              appointmentId: appointment.id,
              templateSlug: "patient_followup",
              recipientPhone: patient.phone,
              variables: {
                patient_name: patient.full_name,
                clinic_name: clinic?.name || "ClinicFlow AI",
                doctor_name: doctor.full_name,
              },
            });
          }
          break;
        }

        case "payment.pending": {
          const { payment, patient, clinic } = payload;
          if (patient?.phone) {
            responseData.whatsapp = await sendWhatsAppMessage({
              clinicId,
              patientId: patient.id,
              appointmentId: payment.appointment_id,
              templateSlug: "payment_reminder",
              recipientPhone: patient.phone,
              variables: {
                patient_name: patient.full_name,
                invoice_number: payment.invoice_number,
                amount:
                  Number(payment.amount) - Number(payment.paid_amount || 0),
                clinic_name: clinic?.name || "ClinicFlow AI",
              },
            });
          }
          break;
        }

        default:
          break;
      }
    }

    // 3. Forward event payload to external n8n Webhook if configured
    if (workflow.n8n_webhook_url) {
      const n8nRes = await axios.post(
        workflow.n8n_webhook_url,
        {
          event,
          workflow_key: workflowKey,
          clinic_id: clinicId,
          timestamp: new Date().toISOString(),
          data: payload,
        },
        { timeout: 8000 },
      );
      responseData.n8n = { status: n8nRes.status, data: n8nRes.data };
    } else if (Object.values(responseData).some((r) => r?.is_simulated)) {
      status = "simulated";
    }
  } catch (err) {
    status = "failed";
    errorMessage = err.message;
  }

  const executionTimeMs = Date.now() - startTime;

  // 4. Update workflow counters & write automation execution log
  await Promise.all([
    supabaseAdmin
      .from("automation_workflows")
      .update({
        last_executed_at: new Date().toISOString(),
        success_count:
          status === "failed"
            ? workflow.success_count
            : workflow.success_count + 1,
        failure_count:
          status === "failed"
            ? workflow.failure_count + 1
            : workflow.failure_count,
      })
      .eq("id", workflow.id),
    supabaseAdmin.from("automation_logs").insert({
      clinic_id: clinicId,
      workflow_id: workflow.id,
      trigger_event: event,
      status,
      payload,
      response_data: responseData,
      error_message: errorMessage,
      execution_time_ms: executionTimeMs,
    }),
  ]);

  return { status, responseData, errorMessage, executionTimeMs };
};

module.exports = { triggerAutomation };
