const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");

const listDoctors = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("doctors")
      .select("*")
      .eq("clinic_id", req.clinicId)
      .order("created_at", { ascending: false });

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const createDoctor = async (req, res, next) => {
  try {
    const {
      full_name,
      email,
      phone,
      specialization,
      qualification,
      experience_years,
      consultation_fee,
      available_days,
      start_time,
      end_time,
    } = req.body;
    if (!full_name || !specialization) {
      return sendError(
        res,
        "Doctor full_name and specialization are required",
        400,
      );
    }

    const { data, error } = await supabaseAdmin
      .from("doctors")
      .insert({
        clinic_id: req.clinicId,
        full_name,
        email: email || null,
        phone: phone || null,
        specialization,
        qualification: qualification || null,
        experience_years: experience_years || 0,
        consultation_fee: consultation_fee ?? 500,
        available_days: available_days || [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        start_time: start_time || "09:00:00",
        end_time: end_time || "17:00:00",
      })
      .select()
      .single();

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, data, "Doctor added successfully", 201);
  } catch (err) {
    next(err);
  }
};

const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("doctors")
      .update(req.body)
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .select()
      .single();

    if (error || !data)
      return sendError(res, error?.message || "Doctor not found", 404);
    return sendSuccess(res, data, "Doctor updated successfully");
  } catch (err) {
    next(err);
  }
};

const deleteDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin
      .from("doctors")
      .delete()
      .eq("clinic_id", req.clinicId)
      .eq("id", id);

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, null, "Doctor removed successfully");
  } catch (err) {
    next(err);
  }
};

// GET /api/doctors/:id/available-slots?date=YYYY-MM-DD
const getDoctorAvailableSlots = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date } = req.query;
    if (!date)
      return sendError(
        res,
        'Query parameter "date" (YYYY-MM-DD) is required',
        400,
      );

    const [{ data: doctor }, { data: settings }, { data: booked }] =
      await Promise.all([
        supabaseAdmin
          .from("doctors")
          .select("*")
          .eq("clinic_id", req.clinicId)
          .eq("id", id)
          .single(),
        supabaseAdmin
          .from("clinic_settings")
          .select("slot_duration_minutes")
          .eq("clinic_id", req.clinicId)
          .maybeSingle(),
        supabaseAdmin
          .from("appointments")
          .select("start_time, end_time")
          .eq("clinic_id", req.clinicId)
          .eq("doctor_id", id)
          .eq("appointment_date", date)
          .in("status", ["pending", "confirmed"]),
      ]);

    if (!doctor) return sendError(res, "Doctor not found", 404);

    const duration = settings?.slot_duration_minutes || 30;
    const [startH, startM] = doctor.start_time.split(":").map(Number);
    const [endH, endM] = doctor.end_time.split(":").map(Number);
    let cursor = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;

    const bookedTimes = new Set(
      (booked || []).map((b) => b.start_time.slice(0, 5)),
    );
    const slots = [];

    while (cursor + duration <= endMinutes) {
      const sh = String(Math.floor(cursor / 60)).padStart(2, "0");
      const sm = String(cursor % 60).padStart(2, "0");
      const eh = String(Math.floor((cursor + duration) / 60)).padStart(2, "0");
      const em = String((cursor + duration) % 60).padStart(2, "0");
      const startStr = `${sh}:${sm}`;
      const endStr = `${eh}:${em}`;

      slots.push({
        start_time: startStr,
        end_time: endStr,
        available: !bookedTimes.has(startStr),
      });
      cursor += duration;
    }

    return sendSuccess(res, slots);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listDoctors,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getDoctorAvailableSlots,
};
