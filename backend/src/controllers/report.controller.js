const { Parser } = require("json2csv");
const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { generateReportPDF } = require("../utils/pdfGenerator");
const { sendEmail } = require("../services/gmail.service");

const getDateBounds = (period = "daily") => {
  const now = new Date();
  const end = now.toISOString().split("T")[0];
  const startObj = new Date(now);

  if (period === "weekly") startObj.setDate(now.getDate() - 7);
  else if (period === "monthly") startObj.setDate(1);

  return {
    start: startObj.toISOString().split("T")[0],
    end,
  };
};

const compileReportData = async (clinicId, period) => {
  const { start, end } = getDateBounds(period);

  const [
    { count: totalPatients },
    { count: newPatients },
    { data: appointments },
    { data: payments },
  ] = await Promise.all([
    supabaseAdmin
      .from("patients")
      .select("*", { count: "exact", head: true })
      .eq("clinic_id", clinicId),
    supabaseAdmin
      .from("patients")
      .select("*", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .gte("registration_date", start)
      .lte("registration_date", end),
    supabaseAdmin
      .from("appointments")
      .select("*, patients(full_name, phone), doctors(full_name)")
      .eq("clinic_id", clinicId)
      .gte("appointment_date", start)
      .lte("appointment_date", end)
      .order("appointment_date", { ascending: false }),
    supabaseAdmin
      .from("payments")
      .select("*, patients(full_name)")
      .eq("clinic_id", clinicId)
      .gte("created_at", `${start}T00:00:00.000Z`)
      .lte("created_at", `${end}T23:59:59.999Z`)
      .order("created_at", { ascending: false }),
  ]);

  const appts = appointments || [];
  const pays = payments || [];

  const revenueGenerated = pays
    .filter((p) => p.status !== "refunded")
    .reduce((sum, p) => sum + Number(p.paid_amount || 0), 0);

  const pendingPayments = pays
    .filter((p) => ["pending", "partially_paid"].includes(p.status))
    .reduce(
      (sum, p) => sum + (Number(p.amount) - Number(p.paid_amount || 0)),
      0,
    );

  return {
    period,
    dateRange: { start, end },
    metrics: {
      totalPatients: totalPatients || 0,
      newPatients: newPatients || 0,
      totalAppointments: appts.length,
      completedAppointments: appts.filter((a) => a.status === "completed")
        .length,
      cancelledAppointments: appts.filter((a) => a.status === "cancelled")
        .length,
      revenueGenerated,
      pendingPayments,
    },
    appointments: appts,
    payments: pays,
  };
};

// GET /api/reports?period=daily|weekly|monthly
const getReport = async (req, res, next) => {
  try {
    const period = ["daily", "weekly", "monthly"].includes(req.query.period)
      ? req.query.period
      : "daily";
    const report = await compileReportData(req.clinicId, period);
    return sendSuccess(res, report);
  } catch (err) {
    next(err);
  }
};

// GET /api/reports/export/csv?period=daily|weekly|monthly
const exportReportCSV = async (req, res, next) => {
  try {
    const period = ["daily", "weekly", "monthly"].includes(req.query.period)
      ? req.query.period
      : "daily";
    const report = await compileReportData(req.clinicId, period);

    const rows = report.appointments.map((a) => ({
      Date: a.appointment_date,
      Time: a.start_time,
      Patient: a.patients?.full_name || "N/A",
      Phone: a.patients?.phone || "N/A",
      Doctor: a.doctors?.full_name || "N/A",
      Status: a.status,
      Reason: a.reason || "",
    }));

    const parser = new Parser({
      fields: [
        "Date",
        "Time",
        "Patient",
        "Phone",
        "Doctor",
        "Status",
        "Reason",
      ],
    });
    const csv = rows.length
      ? parser.parse(rows)
      : "Date,Time,Patient,Phone,Doctor,Status,Reason\n";

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="clinicflow-${period}-report.csv"`,
    );
    return res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
};

// GET /api/reports/export/pdf?period=daily|weekly|monthly
const exportReportPDF = async (req, res, next) => {
  try {
    const period = ["daily", "weekly", "monthly"].includes(req.query.period)
      ? req.query.period
      : "daily";
    const report = await compileReportData(req.clinicId, period);

    const pdfBuffer = await generateReportPDF({
      clinic: req.clinic,
      reportType: period,
      dateRange: report.dateRange,
      metrics: report.metrics,
      appointments: report.appointments,
      payments: report.payments,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="clinicflow-${period}-report.pdf"`,
    );
    return res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

// POST /api/reports/email
const emailReportToAdmin = async (req, res, next) => {
  try {
    const { period = "daily", recipient_email } = req.body;
    const to = recipient_email || req.user.email;
    const report = await compileReportData(req.clinicId, period);

    const pdfBuffer = await generateReportPDF({
      clinic: req.clinic,
      reportType: period,
      dateRange: report.dateRange,
      metrics: report.metrics,
      appointments: report.appointments,
      payments: report.payments,
    });

    const emailResult = await sendEmail({
      clinicId: req.clinicId,
      to,
      subject: `${req.clinic.name} — ${period.toUpperCase()} Clinic Operations Report (${report.dateRange.end})`,
      textBody: `Attached is the ${period} summary report for ${req.clinic.name}.\n\nTotal Appointments: ${report.metrics.totalAppointments}\nCompleted: ${report.metrics.completedAppointments}\nRevenue Generated: INR ${report.metrics.revenueGenerated}\nPending Payments: INR ${report.metrics.pendingPayments}`,
      attachmentBuffer: pdfBuffer,
      attachmentFilename: `clinicflow-${period}-report.pdf`,
    });

    return sendSuccess(res, emailResult, `Report dispatched to ${to}`);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getReport,
  exportReportCSV,
  exportReportPDF,
  emailReportToAdmin,
};
