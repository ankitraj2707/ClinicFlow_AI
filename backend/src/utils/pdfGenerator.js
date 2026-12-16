const PDFDocument = require("pdfkit");

const generateReportPDF = ({
  clinic,
  reportType,
  dateRange,
  metrics,
  appointments,
  payments,
}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: "A4" });
      const chunks = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      // Header
      doc
        .fillColor("#065f46")
        .fontSize(20)
        .font("Helvetica-Bold")
        .text(clinic.name || "ClinicFlow AI", { align: "left" });

      doc
        .fillColor("#4b5563")
        .fontSize(10)
        .font("Helvetica")
        .text(
          `${clinic.address || ""} ${clinic.city ? `• ${clinic.city}` : ""}`,
        )
        .text(
          `Report Type: ${reportType.toUpperCase()} | Period: ${dateRange.start} to ${dateRange.end}`,
        )
        .text(
          `Generated On: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
        );

      doc.moveDown(1);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor("#d1d5db").stroke();
      doc.moveDown(1);

      // Executive Summary Metrics
      doc
        .fillColor("#111827")
        .fontSize(14)
        .font("Helvetica-Bold")
        .text("Executive Summary");
      doc.moveDown(0.5);

      const summaryRows = [
        ["Total Patients (Active Clinic)", String(metrics.totalPatients)],
        ["New Patient Registrations", String(metrics.newPatients)],
        ["Total Appointments", String(metrics.totalAppointments)],
        ["Completed Appointments", String(metrics.completedAppointments)],
        ["Cancelled Appointments", String(metrics.cancelledAppointments)],
        [
          "Revenue Generated",
          `INR ${Number(metrics.revenueGenerated).toLocaleString("en-IN")}`,
        ],
        [
          "Pending Payments",
          `INR ${Number(metrics.pendingPayments).toLocaleString("en-IN")}`,
        ],
      ];

      doc.fontSize(10).font("Helvetica");
      summaryRows.forEach(([label, value]) => {
        const y = doc.y;
        doc.fillColor("#374151").text(label, 50, y);
        doc
          .fillColor("#065f46")
          .font("Helvetica-Bold")
          .text(value, 350, y, { align: "right", width: 190 });
        doc.font("Helvetica").moveDown(0.35);
      });

      doc.moveDown(1);
      doc
        .fillColor("#111827")
        .fontSize(13)
        .font("Helvetica-Bold")
        .text("Recent Appointments in Period");
      doc.moveDown(0.4);

      if (!appointments || appointments.length === 0) {
        doc
          .fontSize(10)
          .font("Helvetica")
          .fillColor("#6b7280")
          .text("No appointments recorded in this period.");
      } else {
        appointments.slice(0, 15).forEach((apt, idx) => {
          doc
            .fontSize(9)
            .fillColor("#1f2937")
            .text(
              `${idx + 1}. ${apt.appointment_date} ${apt.start_time.slice(0, 5)} | Patient: ${apt.patients?.full_name || "N/A"} | Dr. ${apt.doctors?.full_name || "N/A"} | Status: ${apt.status.toUpperCase()}`,
            );
          doc.moveDown(0.2);
        });
      }

      doc.moveDown(1);
      doc
        .fillColor("#111827")
        .fontSize(13)
        .font("Helvetica-Bold")
        .text("Payment Transactions in Period");
      doc.moveDown(0.4);

      if (!payments || payments.length === 0) {
        doc
          .fontSize(10)
          .font("Helvetica")
          .fillColor("#6b7280")
          .text("No payments recorded in this period.");
      } else {
        payments.slice(0, 15).forEach((pay, idx) => {
          doc
            .fontSize(9)
            .fillColor("#1f2937")
            .text(
              `${idx + 1}. ${pay.invoice_number} | Patient: ${pay.patients?.full_name || "N/A"} | Amount: INR ${pay.amount} (Paid: INR ${pay.paid_amount}) | Status: ${pay.status.toUpperCase()}`,
            );
          doc.moveDown(0.2);
        });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generateReportPDF };
