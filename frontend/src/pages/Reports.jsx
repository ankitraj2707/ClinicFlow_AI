import { useState, useEffect } from "react";
import {
  Download,
  FileSpreadsheet,
  Mail,
  BarChart3,
  Users,
  CalendarCheck,
  IndianRupee,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../utils/formatters";
import StatCard from "../components/common/StatCard";
import PageHeader from "../components/common/PageHeader";

export default function Reports() {
  const { user } = useAuth();
  const [period, setPeriod] = useState("daily");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [emailing, setEmailing] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get("/reports", { params: { period } });
        if (active) setReport(data.data);
      } catch {
        if (active) toast.error("Failed to compile clinic report");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [period]);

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

  const visitComparisonData = [
    { name: "New Patients", count: m.newPatients ?? 0, color: "#0284c7" },
    {
      name: "Total Appointments",
      count: m.totalAppointments ?? 0,
      color: "#10b981",
    },
    {
      name: "Completed",
      count: m.completedAppointments ?? 0,
      color: "#047857",
    },
    {
      name: "Cancelled",
      count: m.cancelledAppointments ?? 0,
      color: "#f43f5e",
    },
  ];

  const financialComparisonData = [
    {
      name: "Revenue Collected",
      amount: m.revenueGenerated ?? 0,
      color: "#059669",
    },
    { name: "Pending Dues", amount: m.pendingPayments ?? 0, color: "#f59e0b" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Executive Intelligence"
        title="Automated Clinic Reports"
        subtitle={`Reporting Window: ${report?.dateRange?.start || "—"} to ${report?.dateRange?.end || "—"}`}
        icon={BarChart3}
        actions={
          <>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {["daily", "weekly", "monthly"].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setLoading(true);
                    setPeriod(p);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    period === p
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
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
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> CSV
            </button>

            <button
              onClick={() => handleDownload("pdf")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-rose-600" /> PDF
            </button>

            <button
              onClick={handleEmailAdmin}
              disabled={emailing}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 shadow-xs"
            >
              <Mail className="w-4 h-4" />{" "}
              {emailing ? "Sending..." : "Email Admin"}
            </button>
          </>
        }
      />

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Generating report...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Total Clinic Patients"
              value={m.totalPatients ?? 0}
              icon={Users}
              accent="emerald"
            />
            <StatCard
              title="New Registrations"
              value={m.newPatients ?? 0}
              icon={Users}
              accent="blue"
            />
            <StatCard
              title="Total Appointments"
              value={m.totalAppointments ?? 0}
              icon={CalendarCheck}
              accent="teal"
            />
            <StatCard
              title="Completed Visits"
              value={m.completedAppointments ?? 0}
              icon={CalendarCheck}
              accent="emerald"
            />
            <StatCard
              title="Cancelled Visits"
              value={m.cancelledAppointments ?? 0}
              icon={CalendarCheck}
              accent="rose"
            />
            <StatCard
              title="Revenue Generated"
              value={formatINR(m.revenueGenerated)}
              icon={IndianRupee}
              accent="emerald"
            />
            <StatCard
              title="Pending Payments"
              value={formatINR(m.pendingPayments)}
              icon={IndianRupee}
              accent="amber"
            />
          </div>

          {/* Interactive Report Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900">
                Patient &amp; Appointment Volume
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Activity summary for the selected {period} period
              </p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visitComparisonData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Count"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={48}
                    >
                      {visitComparisonData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-base font-bold text-slate-900">
                Collected vs. Pending Revenue (INR)
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Realized collections compared against unpaid balances
              </p>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financialComparisonData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <Tooltip
                      formatter={(val) => formatINR(val)}
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      dataKey="amount"
                      name="Amount"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={64}
                    >
                      {financialComparisonData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
