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
  Activity,
  Sparkles,
  BarChart2,
  PieChart as PieChartIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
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
  ReferenceLine,
  LabelList,
} from "recharts";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatINR, formatDate, formatTime } from "../utils/formatters";
import StatCard from "../components/common/StatCard";
import StatusBadge from "../components/common/StatusBadge";
import { CardSkeleton } from "../components/common/SkeletonLoader";

const CustomChartTooltip = ({ active, payload, label, isCurrency = false }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-slate-900/95 backdrop-blur-md text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700/80 text-xs space-y-1.5">
      {label && (
        <p className="font-bold text-emerald-300 border-b border-slate-700/80 pb-1 mb-1 uppercase tracking-wider text-[10px]">
          {label}
        </p>
      )}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-2 text-slate-200">
            <span
              className="w-2.5 h-2.5 rounded-full ring-2 ring-white/20"
              style={{ backgroundColor: entry.color || entry.fill }}
            />
            {entry.name}:
          </span>
          <span className="font-extrabold text-white">
            {isCurrency ? formatINR(entry.value) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { clinic, profile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get("/dashboard/overview");
        if (active) setData(res.data.data);
      } catch (err) {
        if (active)
          toast.error(
            err.response?.data?.message || "Failed to load dashboard metrics",
          );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 w-full bg-slate-200 rounded-2xl animate-pulse" />
        <CardSkeleton count={8} />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const widgets = data?.widgets || {};

  const weeklyData = charts.weeklyAppointments || [];
  const monthlyData = charts.monthlyGrowth || [];
  const statusData = (charts.statusDistribution || []).filter(
    (s) => s.value > 0,
  );
  const totalStatusCount = statusData.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  const weeklyTotalVisits = weeklyData.reduce(
    (sum, d) => sum + (d.total || 0),
    0,
  );
  const avgMonthlyRevenue =
    monthlyData.length > 0
      ? Math.round(
          monthlyData.reduce((sum, d) => sum + (d.revenue || 0), 0) /
            monthlyData.length,
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 p-6 sm:p-7 text-white shadow-sm">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <svg
          className="absolute right-8 bottom-0 h-32 w-80 text-emerald-400/10 pointer-events-none"
          viewBox="0 0 320 120"
          fill="none"
        >
          <path
            d="M0 70 H70 L95 20 L125 105 L150 45 L170 70 H320"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200">
              <Sparkles className="w-3 h-3" /> Live Clinical Command Center
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {profile?.full_name?.split(" ")[0] || "Doctor"}
            </h1>
            <p className="text-sm text-emerald-100/80 max-w-2xl">
              Real-time patient flow, INR billing telemetry, and automated
              WhatsApp &amp; Calendar sync for{" "}
              <span className="font-semibold text-white">{clinic?.name}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/patients"
              className="px-4 py-2.5 text-sm font-semibold text-emerald-950 bg-emerald-300 hover:bg-emerald-200 rounded-xl transition-colors shadow-xs"
            >
              + Register Patient
            </Link>
            <Link
              to="/appointments"
              className="px-4 py-2.5 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/20 backdrop-blur-xs rounded-xl transition-colors"
            >
              + Book Appointment
            </Link>
          </div>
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
          title="Completed Visits"
          value={kpis.completedAppointments ?? 0}
          subtitle="All-time completed"
          icon={CheckCircle2}
          accent="teal"
        />
        <StatCard
          title="Pending Appointments"
          value={kpis.pendingAppointments ?? 0}
          subtitle="Awaiting confirmation"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Cancelled Visits"
          value={kpis.cancelledAppointments ?? 0}
          subtitle="Cancelled bookings"
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="Total Revenue"
          value={formatINR(kpis.totalRevenue)}
          subtitle="Cumulative collected"
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          title="Monthly Revenue"
          value={formatINR(kpis.monthlyRevenue)}
          subtitle="Current month billing"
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
        {/* Card 1: Weekly Appointment Telemetry */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md transition-shadow">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-sky-500 to-rose-400" />
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <BarChart2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Weekly Appointment Telemetry
                </h2>
                <p className="text-xs text-slate-500">
                  7-day breakdown of total, completed &amp; cancelled visits
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-bold">
                {weeklyTotalVisits} Visits / 7d
              </span>
            </div>
          </div>

          <div className="h-72 rounded-xl bg-gradient-to-b from-slate-50/70 to-white p-2 border border-slate-100">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyData}
                barGap={6}
                margin={{ top: 18, right: 12, left: -16, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="barTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                    <stop offset="100%" stopColor="#047857" stopOpacity={0.9} />
                  </linearGradient>
                  <linearGradient id="barCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={1} />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity={0.9} />
                  </linearGradient>
                  <linearGradient id="barCancelled" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={1} />
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.9} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fontWeight: 600, fill: "#475569" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip
                  content={<CustomChartTooltip />}
                  cursor={{ fill: "#ecfdf5", radius: 8 }}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{
                    fontSize: "12px",
                    fontWeight: 600,
                    paddingTop: "10px",
                  }}
                />
                <Bar
                  dataKey="total"
                  name="Total"
                  fill="url(#barTotal)"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={22}
                  background={{ fill: "#f1f5f9", radius: 8 }}
                >
                  <LabelList
                    dataKey="total"
                    position="top"
                    formatter={(v) => (v > 0 ? v : "")}
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      fill: "#059669",
                    }}
                  />
                </Bar>
                <Bar
                  dataKey="completed"
                  name="Completed"
                  fill="url(#barCompleted)"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={22}
                >
                  <LabelList
                    dataKey="completed"
                    position="top"
                    formatter={(v) => (v > 0 ? v : "")}
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      fill: "#0284c7",
                    }}
                  />
                </Bar>
                <Bar
                  dataKey="cancelled"
                  name="Cancelled"
                  fill="url(#barCancelled)"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Card 2: Monthly Revenue Trajectory */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md transition-shadow">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Monthly Revenue Trajectory (INR)
                </h2>
                <p className="text-xs text-slate-500">
                  6-month collected consultation &amp; billing performance
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200/70 text-xs font-bold">
                {formatINR(kpis.totalRevenue)} Total
              </span>
            </div>
          </div>

          <div className="h-72 rounded-xl bg-gradient-to-b from-emerald-50/40 to-white p-2 border border-slate-100">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyData}
                margin={{ top: 18, right: 16, left: -8, bottom: 4 }}
              >
                <defs>
                  <linearGradient
                    id="revGradEnhanced"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="65%" stopColor="#14b8a6" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <filter
                    id="glowEmerald"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation="4"
                      floodColor="#059669"
                      floodOpacity="0.35"
                    />
                  </filter>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fontWeight: 600, fill: "#475569" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip content={<CustomChartTooltip isCurrency />} />
                {avgMonthlyRevenue > 0 && (
                  <ReferenceLine
                    y={avgMonthlyRevenue}
                    stroke="#0d9488"
                    strokeDasharray="4 4"
                    label={{
                      value: `Avg ${formatINR(avgMonthlyRevenue)}`,
                      position: "insideTopLeft",
                      fill: "#0f766e",
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#059669"
                  strokeWidth={3.5}
                  fill="url(#revGradEnhanced)"
                  filter="url(#glowEmerald)"
                  dot={{
                    r: 5,
                    fill: "#059669",
                    stroke: "#ffffff",
                    strokeWidth: 2.5,
                  }}
                  activeDot={{
                    r: 7,
                    fill: "#10b981",
                    stroke: "#ecfdf5",
                    strokeWidth: 4,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Patient Growth & Appointment Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 3: Patient Acquisition Growth */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md transition-shadow">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-sky-500 to-indigo-500" />
          <div className="flex items-start justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Patient Acquisition Growth
                </h2>
                <p className="text-xs text-slate-500">
                  New patient registrations across the past 6 months
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200/70 text-xs font-bold shrink-0">
              +{kpis.newPatients ?? 0} This Month
            </span>
          </div>

          <div className="h-68 rounded-xl bg-gradient-to-b from-sky-50/40 to-white p-2 border border-slate-100">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyData}
                margin={{ top: 18, right: 16, left: -16, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="patientGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0284c7" stopOpacity={0.4} />
                    <stop offset="65%" stopColor="#38bdf8" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#0284c7" stopOpacity={0.0} />
                  </linearGradient>
                  <filter
                    id="glowBlue"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation="4"
                      floodColor="#0284c7"
                      floodOpacity="0.32"
                    />
                  </filter>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fontWeight: 600, fill: "#475569" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="patients"
                  name="New Patients"
                  stroke="#0284c7"
                  strokeWidth={3.5}
                  fill="url(#patientGrad)"
                  filter="url(#glowBlue)"
                  dot={{
                    r: 5,
                    fill: "#0284c7",
                    stroke: "#ffffff",
                    strokeWidth: 2.5,
                  }}
                  activeDot={{
                    r: 7,
                    fill: "#38bdf8",
                    stroke: "#e0f2fe",
                    strokeWidth: 4,
                  }}
                >
                  <LabelList
                    dataKey="patients"
                    position="top"
                    offset={10}
                    formatter={(v) => (v > 0 ? `+${v}` : "")}
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      fill: "#0369a1",
                    }}
                  />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Card 4: Appointment Status Distribution */}
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400" />
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <PieChartIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Appointment Status Distribution
                </h2>
                <p className="text-xs text-slate-500">
                  Proportional breakdown across all appointment outcomes
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold shrink-0">
              {totalStatusCount} Logged
            </span>
          </div>

          <div className="h-56 relative my-auto">
            {statusData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                <Activity className="w-8 h-8 mb-2 text-slate-300" />
                No appointment data recorded yet
              </div>
            ) : (
              <>
                {/* Decorative outer & inner concentric ring accents */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 rounded-full border border-dashed border-slate-200/90" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
                    {totalStatusCount}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest mt-0.5">
                    Total Visits
                  </span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={statusData.length > 1 ? 5 : 0}
                      cornerRadius={8}
                      startAngle={90}
                      endAngle={-270}
                    >
                      {statusData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color}
                          stroke="#ffffff"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </>
            )}
          </div>

          {/* Rich Status Breakdown Pills */}
          {statusData.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2.5">
              {statusData.map((item) => {
                const pct =
                  totalStatusCount > 0
                    ? Math.round((item.value / totalStatusCount) * 100)
                    : 0;
                return (
                  <div
                    key={item.name}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-semibold text-slate-700">
                      {item.name}
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {item.value}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Operational Widgets Row: Automation & WhatsApp Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-white to-emerald-50/40 rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-500/20">
              <Workflow className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Automation Workflow Engine
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                <span className="font-semibold text-emerald-700">
                  {widgets.automationStats?.active ?? 0}
                </span>{" "}
                of {widgets.automationStats?.total ?? 8} workflows active •{" "}
                <span className="font-semibold">
                  {widgets.automationStats?.totalExecutions ?? 0}
                </span>{" "}
                runs
              </p>
            </div>
          </div>
          <Link
            to="/automations"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            Manage <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-gradient-to-br from-white to-teal-50/40 rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shadow-sm shadow-teal-500/20">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                WhatsApp Notification Telemetry
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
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
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            Configure <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Bottom Widgets: Today's Schedule, Recent Patients & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Today&apos;s Schedule &amp; Upcoming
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
            <div className="py-12 text-center text-sm text-slate-500 bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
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
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 mt-0.5">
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

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Recent Registrations
              </h3>
              <Link
                to="/patients"
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="space-y-2.5">
              {(widgets.recentPatients || []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  No patients registered yet.
                </p>
              ) : (
                widgets.recentPatients.map((p) => (
                  <Link
                    key={p.id}
                    to={`/patients/${p.id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200/70 transition-all"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                        {p.full_name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {p.full_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {p.patient_code} • {p.phone}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {formatDate(p.registration_date)}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Recent Activity
            </h3>
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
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
