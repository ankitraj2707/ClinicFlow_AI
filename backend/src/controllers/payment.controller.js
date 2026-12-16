const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { logActivity } = require("../utils/logger");
const { triggerAutomation } = require("../services/automation.service");

const generateInvoiceNumber = async (clinicId) => {
  const { count } = await supabaseAdmin
    .from("payments")
    .select("*", { count: "exact", head: true })
    .eq("clinic_id", clinicId);
  const seq = String((count || 0) + 1001).padStart(5, "0");
  return `INV-${new Date().getFullYear()}-${seq}`;
};

// GET /api/payments
const listPayments = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = supabaseAdmin
      .from("payments")
      .select(
        "*, patients(id, patient_code, full_name, phone), doctors(id, full_name, specialization)",
      )
      .eq("clinic_id", req.clinicId)
      .order("created_at", { ascending: false });

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) return sendError(res, error.message, 400);

    // Doctor-wise revenue breakdown
    const doctorRevenueMap = {};
    (data || []).forEach((p) => {
      if (p.status === "refunded") return;
      const docName = p.doctors?.full_name || "General Clinic";
      doctorRevenueMap[docName] =
        (doctorRevenueMap[docName] || 0) + Number(p.paid_amount || 0);
    });

    const doctorWiseRevenue = Object.entries(doctorRevenueMap).map(
      ([doctor, revenue]) => ({
        doctor,
        revenue,
      }),
    );

    return sendSuccess(res, {
      payments: data || [],
      doctorWiseRevenue,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/payments
const createPayment = async (req, res, next) => {
  try {
    const {
      patient_id,
      appointment_id,
      doctor_id,
      amount,
      paid_amount,
      payment_method,
      transaction_reference,
      notes,
    } = req.body;

    let computedStatus = req.body.status;
    if (!computedStatus) {
      if (paid_amount >= amount && amount > 0) computedStatus = "paid";
      else if (paid_amount > 0 && paid_amount < amount)
        computedStatus = "partially_paid";
      else computedStatus = "pending";
    }

    const invoiceNumber = await generateInvoiceNumber(req.clinicId);

    const { data: payment, error } = await supabaseAdmin
      .from("payments")
      .insert({
        clinic_id: req.clinicId,
        patient_id,
        appointment_id: appointment_id || null,
        doctor_id: doctor_id || null,
        invoice_number: invoiceNumber,
        amount,
        paid_amount,
        currency: "INR",
        status: computedStatus,
        payment_method,
        transaction_reference: transaction_reference || null,
        notes: notes || null,
        paid_at: computedStatus === "paid" ? new Date().toISOString() : null,
      })
      .select("*, patients(*), doctors(*)")
      .single();

    if (error) return sendError(res, error.message, 400);

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: "payment.recorded",
      entityType: "payment",
      entityId: payment.id,
      description: `Created invoice ${invoiceNumber} (INR ${amount}) for ${payment.patients?.full_name}`,
    });

    if (["pending", "partially_paid"].includes(payment.status)) {
      triggerAutomation({
        clinicId: req.clinicId,
        event: "payment.pending",
        payload: { payment, patient: payment.patients, clinic: req.clinic },
      }).catch(() => {});
    }

    return sendSuccess(res, payment, "Payment recorded successfully", 201);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/payments/:id
const updatePayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (updates.status === "paid" && !updates.paid_at) {
      updates.paid_at = new Date().toISOString();
    }

    const { data: updated, error } = await supabaseAdmin
      .from("payments")
      .update(updates)
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .select("*, patients(*), doctors(*)")
      .single();

    if (error || !updated)
      return sendError(res, error?.message || "Payment not found", 404);

    return sendSuccess(res, updated, "Payment updated successfully");
  } catch (err) {
    next(err);
  }
};

// POST /api/payments/:id/remind
const sendPaymentReminder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: payment } = await supabaseAdmin
      .from("payments")
      .select("*, patients(*)")
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .single();

    if (!payment) return sendError(res, "Payment record not found", 404);

    const result = await triggerAutomation({
      clinicId: req.clinicId,
      event: "payment.pending",
      payload: { payment, patient: payment.patients, clinic: req.clinic },
    });

    return sendSuccess(res, result, "Payment reminder triggered");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listPayments,
  createPayment,
  updatePayment,
  sendPaymentReminder,
};
