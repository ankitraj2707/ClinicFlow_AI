const { GoogleGenAI } = require("@google/genai");
const config = require("../config/env");
const { supabaseAdmin } = require("../config/supabase");

const SYSTEM_GUARDRAIL = `You are ClinicFlow AI, an intelligent clinic operations and administrative assistant.
Your responsibilities:
- Help clinic administrators, doctors, and receptionists retrieve patient details, summarize appointment schedules, draft polite patient messages (reminders, follow-ups, billing notices), and analyze operational metrics.
STRICT SAFETY BOUNDARIES:
- You MUST NEVER diagnose medical conditions, interpret clinical lab results as a medical diagnosis, prescribe medications, recommend drug dosages, or replace professional medical judgment.
- If a user asks for a medical diagnosis or prescription, politely decline and advise consulting a licensed physician.
- Base answers strictly on the provided clinic context. Keep responses clear, structured, and concise.`;

const generateClinicAssistantResponse = async ({
  clinicId,
  clinicName,
  userRole,
  prompt,
  history = [],
}) => {
  const today = new Date().toISOString().split("T")[0];

  // Fetch live clinic operational context for grounded answers
  const [
    { data: todayAppointments },
    { data: recentPatients },
    { count: totalPatients },
    { data: pendingPayments },
  ] = await Promise.all([
    supabaseAdmin
      .from("appointments")
      .select(
        "appointment_date, start_time, status, reason, patients(full_name, phone), doctors(full_name, specialization)",
      )
      .eq("clinic_id", clinicId)
      .eq("appointment_date", today)
      .order("start_time", { ascending: true }),
    supabaseAdmin
      .from("patients")
      .select("patient_code, full_name, age, gender, phone, medical_history")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false })
      .limit(10),
    supabaseAdmin
      .from("patients")
      .select("*", { count: "exact", head: true })
      .eq("clinic_id", clinicId),
    supabaseAdmin
      .from("payments")
      .select(
        "invoice_number, amount, paid_amount, status, patients(full_name)",
      )
      .eq("clinic_id", clinicId)
      .in("status", ["pending", "partially_paid"])
      .limit(10),
  ]);

  const contextSnapshot = {
    clinic_name: clinicName,
    user_role: userRole,
    current_date: today,
    total_registered_patients: totalPatients || 0,
    todays_appointments: todayAppointments || [],
    recent_patients: recentPatients || [],
    pending_payments: pendingPayments || [],
  };

  if (!config.gemini.apiKey) {
    return {
      reply: `[Simulation Mode — GEMINI_API_KEY not configured]\n\nHere is a live summary for **${clinicName}** (${today}):\n• **Total Patients:** ${contextSnapshot.total_registered_patients}\n• **Today's Appointments:** ${contextSnapshot.todays_appointments.length}\n• **Pending Invoices:** ${contextSnapshot.pending_payments.length}\n\nConfigure \`GEMINI_API_KEY\` in \`backend/.env\` to enable full natural-language AI assistance.`,
      is_simulated: true,
    };
  }

  const ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });

  const conversationText = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Staff" : "Assistant"}: ${m.content}`)
    .join("\n");

  const fullPrompt = `${SYSTEM_GUARDRAIL}

--- LIVE CLINIC CONTEXT (JSON) ---
${JSON.stringify(contextSnapshot, null, 2)}

--- CONVERSATION HISTORY ---
${conversationText}

Staff (${userRole}): ${prompt}
Assistant:`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: fullPrompt,
  });

  return {
    reply: response.text || "I could not generate a response at this moment.",
    is_simulated: false,
  };
};

module.exports = { generateClinicAssistantResponse };
