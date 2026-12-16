import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  CalendarCheck,
  CheckCircle2,
  Clock,
  XCircle,
  IndianRupee,
  TrendingUp,
  UserPlus,
  Workflow,
  MessageSquare,
  ArrowUpRight,
  Calendar,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatINR, formatDate, formatTime } from "../utils/formatters";
import StatCard from "../components/common/StatCard";
import StatusBadge from "../components/common/StatusBadge";
import { CardSkeleton } from "../components/common/SkeletonLoader";

export default function Dashboard() {
  const { clinic, profile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get("/dashboard/overview");
        setData(res.data.data);
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Failed to load dashboard metrics",
        );
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
        <CardSkeleton count={8} />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const widgets = data?.widgets || {};

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome back, {profile?.full_name?.split(" ")[0] || "Doctor"}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live clinical operations, revenue analytics, and automation
            telemetry for{" "}
            <span className="font-medium text-slate-700">{clinic?.name}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/patients"
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
          >
            + Register Patient
          </Link>
          <Link
            to="/appointments"
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors shadow-xs"
          >
            + Book Appointment
          </Link>
        </div>
      </div>

      {/* 8 KPI Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Patients"
          value={kpis.totalPatients ?? 0}
          subtitle="Active clinic directory"
          icon={Users}
          accent="emerald"
        />
        <StatCard
          title="Today's Appointments"
          value={kpis.todaysAppointments ?? 0}
          subtitle="Scheduled for today"
          icon={CalendarCheck}
          accent="blue"
        />
        <StatCard
          title="Completed Appointments"
          value={kpis.completedAppointments ?? 0}
          subtitle="All-time completed visits"
          icon={CheckCircle2}
          accent="teal"
        />
        <StatCard
          title="Pending Appointments"
          value={kpis.pendingAppointments ?? 0}
          subtitle="Awaiting confirmation/visit"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Cancelled Appointments"
          value={kpis.cancelledAppointments ?? 0}
          subtitle="Cancelled bookings"
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="Total Revenue"
          value={formatINR(kpis.totalRevenue)}
          subtitle="Cumulative collected (INR)"
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          title="Monthly Revenue"
          value={formatINR(kpis.monthlyRevenue)}
          subtitle="Current calendar month"
          icon={TrendingUp}
          accent="teal"
        />
        <StatCard
          title="New Patients"
          value={kpis.newPatients ?? 0}
          subtitle="Registered this month"
          icon={UserPlus}
          accent="blue"
        />
      </div>

      {/* Charts Row 1: Weekly Appointments & Monthly Revenue Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Weekly Appointment Statistics
            </h2>
            <p className="text-xs text-slate-500">
              Total, completed, and cancelled visits over the last 7 days
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.weeklyAppointments || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="total"
                  name="Total"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="#047857"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="cancelled"
                  name="Cancelled"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Revenue Growth (INR)
            </h2>
            <p className="text-xs text-slate-500">
              Collected revenue trajectory over the past 6 months
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyGrowth || []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Patient Growth & Appointment Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Patient Growth
            </h2>
            <p className="text-xs text-slate-500">
              New patient registrations per month
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyGrowth || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="patients"
                  name="New Patients"
                  stroke="#0284c7"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#0284c7" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Appointment Status Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Breakdown across all appointment states
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(charts.statusDistribution || []).filter(
                    (s) => s.value > 0,
                  )}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                >
                  {(charts.statusDistribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Widgets Row: Automation & WhatsApp Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Workflow className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Automation Workflow Engine
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {widgets.automationStats?.active ?? 0} of{" "}
                {widgets.automationStats?.total ?? 8} workflows active •{" "}
                {widgets.automationStats?.totalExecutions ?? 0} successful runs
              </p>
            </div>
          </div>
          <Link
            to="/automations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Manage <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                WhatsApp Notification Status
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sent:{" "}
                <span className="font-semibold text-emerald-700">
                  {widgets.whatsappStats?.sent ?? 0}
                </span>{" "}
                • Simulated:{" "}
                <span className="font-semibold text-indigo-600">
                  {widgets.whatsappStats?.simulated ?? 0}
                </span>{" "}
                • Failed:{" "}
                <span className="font-semibold text-rose-600">
                  {widgets.whatsappStats?.failed ?? 0}
                </span>
              </p>
            </div>
          </div>
          <Link
            to="/integrations"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Configure <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Bottom Widgets: Today's Schedule, Upcoming Appointments, Recent Patients & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule & Upcoming */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Today&apos;s Schedule & Upcoming
              </h2>
              <p className="text-xs text-slate-500">
                Immediate patient queue and upcoming confirmed slots
              </p>
            </div>
            <Link
              to="/appointments"
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              Full Schedule
            </Link>
          </div>

          {(widgets.upcomingAppointments || []).length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No upcoming appointments scheduled. Click &ldquo;+ Book
              Appointment&rdquo; to schedule one.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {widgets.upcomingAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {apt.patients?.full_name}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          ({apt.patients?.patient_code})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Dr. {apt.doctors?.full_name} (
                        {apt.doctors?.specialization}) •{" "}
                        {apt.reason || "Consultation"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-slate-800">
                        {formatDate(apt.appointment_date)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatTime(apt.start_time)}
                      </p>
                    </div>
                    <StatusBadge status={apt.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Patients & Activity Feed */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Recent Registrations
              </h3>
              <Link
                to="/patients"
                className="text-xs font-medium text-emerald-600 hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {(widgets.recentPatients || []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  No patients registered yet.
                </p>
              ) : (
                widgets.recentPatients.map((p) => (
                  <Link
                    key={p.id}
                    to={`/patients/${p.id}`}
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {p.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.patient_code} • {p.phone}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatDate(p.registration_date)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Recent Activity
            </h3>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {(widgets.recentActivities || []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  No activity recorded yet.
                </p>
              ) : (
                widgets.recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="text-xs border-l-2 border-emerald-500 pl-3 py-0.5"
                  >
                    <p className="text-slate-800 font-medium">
                      {act.description}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(act.created_at).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
