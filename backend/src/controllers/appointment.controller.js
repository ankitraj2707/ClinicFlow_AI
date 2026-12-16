const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { logActivity } = require("../utils/logger");
const { triggerAutomation } = require("../services/automation.service");
const { sendWhatsAppMessage } = require("../services/whatsapp.service");

const checkSlotConflict = async ({
  clinicId,
  doctorId,
  date,
  startTime,
  endTime,
  excludeAppointmentId = null,
}) => {
  let query = supabaseAdmin
    .from("appointments")
    .select("id, start_time, end_time")
    .eq("clinic_id", clinicId)
    .eq("doctor_id", doctorId)
    .eq("appointment_date", date)
    .in("status", ["pending", "confirmed"]);

  if (excludeAppointmentId) {
    query = query.neq("id", excludeAppointmentId);
  }

  const { data: existing } = await query;
  if (!existing) return false;

  const newStart = startTime.slice(0, 5);
  const newEnd = endTime.slice(0, 5);

  return existing.some((apt) => {
    const exStart = apt.start_time.slice(0, 5);
    const exEnd = apt.end_time.slice(0, 5);
    return newStart < exEnd && newEnd > exStart;
  });
};

const listAppointments = async (req, res, next) => {
  try {
    const { date, start_date, end_date, doctor_id, status, patient_id } =
      req.query;

    let query = supabaseAdmin
      .from("appointments")
      .select(
        "*, patients(id, patient_code, full_name, phone, age, gender), doctors(id, full_name, specialization, consultation_fee)",
      )
      .eq("clinic_id", req.clinicId)
      .order("appointment_date", { ascending: true })
      .order("start_time", { ascending: true });

    if (date) query = query.eq("appointment_date", date);
    if (start_date) query = query.gte("appointment_date", start_date);
    if (end_date) query = query.lte("appointment_date", end_date);
    if (doctor_id) query = query.eq("doctor_id", doctor_id);
    if (status && status !== "all") query = query.eq("status", status);
    if (patient_id) query = query.eq("patient_id", patient_id);

    const { data, error } = await query;
    if (error) return sendError(res, error.message, 400);

    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const {
      patient_id,
      doctor_id,
      appointment_date,
      start_time,
      end_time,
      status,
      reason,
      notes,
    } = req.body;

    const hasConflict = await checkSlotConflict({
      clinicId: req.clinicId,
      doctorId: doctor_id,
      date: appointment_date,
      startTime: start_time,
      endTime: end_time,
    });

    if (hasConflict) {
      return sendError(
        res,
        "Double-booking prevented: This doctor already has an active appointment during that time slot.",
        409,
      );
    }

    const { data: appointment, error } = await supabaseAdmin
      .from("appointments")
      .insert({
        clinic_id: req.clinicId,
        patient_id,
        doctor_id,
        appointment_date,
        start_time,
        end_time,
        status: status || "pending",
        reason: reason || null,
        notes: notes || null,
        created_by: req.user.id,
      })
      .select("*, patients(*), doctors(*)")
      .single();

    if (error) return next(error);

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: "appointment.booked",
      entityType: "appointment",
      entityId: appointment.id,
      description: `Booked appointment for ${appointment.patients?.full_name} with Dr. ${appointment.doctors?.full_name} on ${appointment_date}`,
    });

    if (appointment.status === "confirmed") {
      triggerAutomation({
        clinicId: req.clinicId,
        event: "appointment.confirmed",
        payload: {
          appointment,
          patient: appointment.patients,
          doctor: appointment.doctors,
          clinic: req.clinic,
        },
      }).catch((e) => console.error(e.message));
    }

    return sendSuccess(
      res,
      appointment,
      "Appointment booked successfully",
      201,
    );
  } catch (err) {
    next(err);
  }
};

const updateAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("appointments")
      .select("*, patients(*), doctors(*)")
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .single();

    if (fetchError || !existing)
      return sendError(res, "Appointment not found", 404);

    const nextDoctorId = req.body.doctor_id || existing.doctor_id;
    const nextDate = req.body.appointment_date || existing.appointment_date;
    const nextStart = req.body.start_time || existing.start_time;
    const nextEnd = req.body.end_time || existing.end_time;
    const nextStatus = req.body.status || existing.status;

    const isRescheduled =
      req.body.appointment_date !== undefined ||
      req.body.start_time !== undefined ||
      req.body.doctor_id !== undefined;

    if (["pending", "confirmed"].includes(nextStatus) && isRescheduled) {
      const hasConflict = await checkSlotConflict({
        clinicId: req.clinicId,
        doctorId: nextDoctorId,
        date: nextDate,
        startTime: nextStart,
        endTime: nextEnd,
        excludeAppointmentId: id,
      });

      if (hasConflict) {
        return sendError(
          res,
          "Double-booking prevented: The selected doctor and time slot are unavailable.",
          409,
        );
      }
    }

    const { data: updated, error } = await supabaseAdmin
      .from("appointments")
      .update(req.body)
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .select("*, patients(*), doctors(*)")
      .single();

    if (error) return next(error);

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: `appointment.${updated.status}`,
      entityType: "appointment",
      entityId: updated.id,
      description: `Updated appointment for ${updated.patients?.full_name} (Status: ${updated.status})`,
    });

    if (isRescheduled && ["pending", "confirmed"].includes(updated.status)) {
      if (updated.patients?.phone) {
        sendWhatsAppMessage({
          clinicId: req.clinicId,
          patientId: updated.patient_id,
          appointmentId: updated.id,
          templateSlug: "appointment_rescheduled",
          recipientPhone: updated.patients.phone,
          variables: {
            patient_name: updated.patients.full_name,
            doctor_name: updated.doctors.full_name,
            appointment_date: updated.appointment_date,
            appointment_time: updated.start_time.slice(0, 5),
          },
        }).catch(() => {});
      }
      triggerAutomation({
        clinicId: req.clinicId,
        event: "appointment.calendar_sync",
        payload: {
          appointment: updated,
          patient: updated.patients,
          doctor: updated.doctors,
          clinic: req.clinic,
          action: "upsert",
        },
      }).catch(() => {});
    } else if (
      existing.status !== "confirmed" &&
      updated.status === "confirmed"
    ) {
      triggerAutomation({
        clinicId: req.clinicId,
        event: "appointment.confirmed",
        payload: {
          appointment: updated,
          patient: updated.patients,
          doctor: updated.doctors,
          clinic: req.clinic,
        },
      }).catch(() => {});
    } else if (
      existing.status !== "cancelled" &&
      updated.status === "cancelled"
    ) {
      triggerAutomation({
        clinicId: req.clinicId,
        event: "appointment.cancelled",
        payload: {
          appointment: updated,
          patient: updated.patients,
          doctor: updated.doctors,
          clinic: req.clinic,
        },
      }).catch(() => {});
    } else if (
      existing.status !== "completed" &&
      updated.status === "completed"
    ) {
      triggerAutomation({
        clinicId: req.clinicId,
        event: "appointment.completed",
        payload: {
          appointment: updated,
          patient: updated.patients,
          doctor: updated.doctors,
          clinic: req.clinic,
        },
      }).catch(() => {});
    }

    return sendSuccess(res, updated, "Appointment updated successfully");
  } catch (err) {
    next(err);
  }
};

const sendManualReminder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: appointment } = await supabaseAdmin
      .from("appointments")
      .select("*, patients(*), doctors(*)")
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .single();

    if (!appointment) return sendError(res, "Appointment not found", 404);

    const result = await triggerAutomation({
      clinicId: req.clinicId,
      event: "appointment.reminder",
      payload: {
        appointment,
        patient: appointment.patients,
        doctor: appointment.doctors,
        clinic: req.clinic,
      },
    });

    await supabaseAdmin
      .from("appointments")
      .update({ reminder_sent: true })
      .eq("id", id);

    return sendSuccess(res, result, "Appointment reminder triggered");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listAppointments,
  createAppointment,
  updateAppointment,
  sendManualReminder,
};
