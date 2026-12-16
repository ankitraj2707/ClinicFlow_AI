import { useState, useEffect, useCallback } from "react";
import { Download, FileSpreadsheet, Mail } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/formatters";
import StatCard from "../components/common/StatCard";

export default function Reports() {
  const { user } = useAuth();
  const [period, setPeriod] = useState("daily");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailing, setEmailing] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/reports", { params: { period } });
      setReport(data.data);
    } catch {
      toast.error("Failed to compile clinic report");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownload = async (format) => {
    try {
      const response = await api.get(`/reports/export/${format}`, {
        params: { period },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `clinicflow-${period}-report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`${format.toUpperCase()} report downloaded`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()}`);
    }
  };

  const handleEmailAdmin = async () => {
    setEmailing(true);
    try {
      await api.post("/reports/email", {
        period,
        recipient_email: user?.email,
      });
      toast.success(`Report emailed to ${user?.email}`);
    } catch {
      toast.error("Failed to dispatch email report");
    } finally {
      setEmailing(false);
    }
  };

  const m = report?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Automated Clinic Reports
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Period: {report?.dateRange?.start || "—"} to{" "}
            {report?.dateRange?.end || "—"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {["daily", "weekly", "monthly"].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  period === p
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={() => handleDownload("csv")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Export CSV
          </button>

          <button
            onClick={() => handleDownload("pdf")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
          >
            <Download className="w-4 h-4 text-rose-600" /> Download PDF
          </button>

          <button
            onClick={handleEmailAdmin}
            disabled={emailing}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50"
          >
            <Mail className="w-4 h-4" />{" "}
            {emailing ? "Sending..." : "Email Admin"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Generating report...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Clinic Patients"
            value={m.totalPatients ?? 0}
          />
          <StatCard
            title="New Registrations"
            value={m.newPatients ?? 0}
            accent="blue"
          />
          <StatCard
            title="Total Appointments"
            value={m.totalAppointments ?? 0}
            accent="teal"
          />
          <StatCard
            title="Completed Visits"
            value={m.completedAppointments ?? 0}
            accent="emerald"
          />
          <StatCard
            title="Cancelled Visits"
            value={m.cancelledAppointments ?? 0}
            accent="rose"
          />
          <StatCard
            title="Revenue Generated"
            value={formatINR(m.revenueGenerated)}
            accent="emerald"
          />
          <StatCard
            title="Pending Payments"
            value={formatINR(m.pendingPayments)}
            accent="amber"
          />
        </div>
      )}
    </div>
  );
}
