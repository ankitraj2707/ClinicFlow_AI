const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { logActivity } = require("../utils/logger");
const { triggerAutomation } = require("../services/automation.service");

const generatePatientCode = async (clinicId) => {
  const { count } = await supabaseAdmin
    .from("patients")
    .select("*", { count: "exact", head: true })
    .eq("clinic_id", clinicId);
  const nextNum = (count || 0) + 1001;
  return `PAT-${nextNum}`;
};

// GET /api/patients
const listPatients = async (req, res, next) => {
  try {
    const { search = "", gender = "", page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const from = (pageNum - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabaseAdmin
      .from("patients")
      .select("*", { count: "exact" })
      .eq("clinic_id", req.clinicId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (search.trim()) {
      const q = search.trim();
      query = query.or(
        `full_name.ilike.%${q}%,phone.ilike.%${q}%,patient_code.ilike.%${q}%,email.ilike.%${q}%`,
      );
    }

    if (gender && gender !== "all") {
      query = query.eq("gender", gender);
    }

    const { data, count, error } = await query;
    if (error) return sendError(res, error.message, 400);

    return sendSuccess(res, data, "Patients fetched", 200, {
      total: count || 0,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/patients/:id
const getPatientById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [
      { data: patient, error },
      { data: appointments },
      { data: medicalRecords },
      { data: prescriptions },
      { data: payments },
    ] = await Promise.all([
      supabaseAdmin
        .from("patients")
        .select("*")
        .eq("clinic_id", req.clinicId)
        .eq("id", id)
        .single(),
      supabaseAdmin
        .from("appointments")
        .select("*, doctors(id, full_name, specialization)")
        .eq("clinic_id", req.clinicId)
        .eq("patient_id", id)
        .order("appointment_date", { ascending: false }),
      supabaseAdmin
        .from("medical_records")
        .select("*, doctors(id, full_name, specialization)")
        .eq("clinic_id", req.clinicId)
        .eq("patient_id", id)
        .order("visit_date", { ascending: false }),
      supabaseAdmin
        .from("prescriptions")
        .select("*, doctors(id, full_name, specialization)")
        .eq("clinic_id", req.clinicId)
        .eq("patient_id", id)
        .order("issued_date", { ascending: false }),
      supabaseAdmin
        .from("payments")
        .select("*")
        .eq("clinic_id", req.clinicId)
        .eq("patient_id", id)
        .order("created_at", { ascending: false }),
    ]);

    if (error || !patient) return sendError(res, "Patient not found", 404);

    return sendSuccess(res, {
      patient,
      appointments: appointments || [],
      medical_records: medicalRecords || [],
      prescriptions: prescriptions || [],
      payments: payments || [],
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/patients
const createPatient = async (req, res, next) => {
  try {
    const patientCode = await generatePatientCode(req.clinicId);
    const { data: patient, error } = await supabaseAdmin
      .from("patients")
      .insert({
        ...req.body,
        clinic_id: req.clinicId,
        patient_code: patientCode,
        created_by: req.user.id,
      })
      .select()
      .single();

    if (error) return sendError(res, error.message, 400);

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: "patient.created",
      entityType: "patient",
      entityId: patient.id,
      description: `Registered patient ${patient.full_name} (${patient.patient_code})`,
    });

    // Fire async automation (Sheets sync + welcome WhatsApp + n8n)
    triggerAutomation({
      clinicId: req.clinicId,
      event: "patient.created",
      payload: { patient, clinic: req.clinic },
    }).catch((e) => console.error("[Automation Error]:", e.message));

    return sendSuccess(res, patient, "Patient registered successfully", 201);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/patients/:id
const updatePatient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: updated, error } = await supabaseAdmin
      .from("patients")
      .update(req.body)
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .select()
      .single();

    if (error || !updated)
      return sendError(res, error?.message || "Patient not found", 404);

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: "patient.updated",
      entityType: "patient",
      entityId: updated.id,
      description: `Updated patient record for ${updated.full_name}`,
    });

    return sendSuccess(res, updated, "Patient updated successfully");
  } catch (err) {
    next(err);
  }
};

// DELETE /api/patients/:id
const deletePatient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: existing } = await supabaseAdmin
      .from("patients")
      .select("full_name, patient_code")
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .single();

    if (!existing) return sendError(res, "Patient not found", 404);

    const { error } = await supabaseAdmin
      .from("patients")
      .delete()
      .eq("clinic_id", req.clinicId)
      .eq("id", id);

    if (error) return sendError(res, error.message, 400);

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: "patient.deleted",
      entityType: "patient",
      entityId: id,
      description: `Deleted patient ${existing.full_name} (${existing.patient_code})`,
    });

    return sendSuccess(res, null, "Patient deleted successfully");
  } catch (err) {
    next(err);
  }
};

// POST /api/patients/:id/medical-records
const addMedicalRecord = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("medical_records")
      .insert({
        ...req.body,
        clinic_id: req.clinicId,
        patient_id: id,
        doctor_id: req.body.doctor_id || req.doctorRecord?.id || null,
      })
      .select("*, doctors(id, full_name, specialization)")
      .single();

    if (error) return sendError(res, error.message, 400);

    return sendSuccess(res, data, "Medical record added", 201);
  } catch (err) {
    next(err);
  }
};

// POST /api/patients/:id/prescriptions
const addPrescription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("prescriptions")
      .insert({
        ...req.body,
        clinic_id: req.clinicId,
        patient_id: id,
        doctor_id: req.body.doctor_id || req.doctorRecord?.id || null,
      })
      .select("*, doctors(id, full_name, specialization)")
      .single();

    if (error) return sendError(res, error.message, 400);

    return sendSuccess(res, data, "Prescription saved", 201);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  addMedicalRecord,
  addPrescription,
};
