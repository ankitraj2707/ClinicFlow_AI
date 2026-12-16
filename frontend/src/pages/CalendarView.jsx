import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, CalendarPlus } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { formatTime } from "../utils/formatters";
import StatusBadge from "../components/common/StatusBadge";
import AppointmentModal from "../components/appointments/AppointmentModal";

const toISODate = (dateObj) => dateObj.toISOString().split("T")[0];

export default function CalendarView() {
  const [viewMode, setViewMode] = useState("weekly"); // daily | weekly | monthly
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedDateForBooking, setSelectedDateForBooking] = useState(
    toISODate(new Date()),
  );

  const getDateRange = useCallback(() => {
    const base = new Date(anchorDate);
    if (viewMode === "daily") {
      const d = toISODate(base);
      return { start: d, end: d, days: [new Date(base)] };
    }
    if (viewMode === "weekly") {
      const dayOfWeek = base.getDay();
      const startObj = new Date(base);
      startObj.setDate(base.getDate() - dayOfWeek);
      const days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(startObj);
        d.setDate(startObj.getDate() + i);
        days.push(d);
      }
      return { start: toISODate(days[0]), end: toISODate(days[6]), days };
    }
    // Monthly
    const firstDay = new Date(base.getFullYear(), base.getMonth(), 1);
    const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    const startPad = firstDay.getDay();
    const gridStart = new Date(firstDay);
    gridStart.setDate(firstDay.getDate() - startPad);

    const days = [];
    for (let i = 0; i < 35; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      days.push(d);
    }
    return {
      start: toISODate(days[0]),
      end: toISODate(days[days.length - 1]),
      days,
      monthIndex: base.getMonth(),
    };
  }, [anchorDate, viewMode]);

  const { start, end, days, monthIndex } = getDateRange();

  const fetchSchedule = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/appointments", {
        params: { start_date: start, end_date: end },
      });
      setAppointments(data.data || []);
    } catch {
      toast.error("Failed to load schedule");
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const stepPeriod = (dir) => {
    const next = new Date(anchorDate);
    if (viewMode === "daily") next.setDate(next.getDate() + dir);
    else if (viewMode === "weekly") next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setAnchorDate(next);
  };

  const openBookOnDate = (isoDate) => {
    setSelectedDateForBooking(isoDate);
    setBookingModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Schedule Calendar
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {anchorDate.toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {["daily", "weekly", "monthly"].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  viewMode === mode
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
            <button
              onClick={() => stepPeriod(-1)}
              className="p-1.5 hover:bg-slate-100 rounded-lg"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setAnchorDate(new Date())}
              className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              Today
            </button>
            <button
              onClick={() => stepPeriod(1)}
              className="p-1.5 hover:bg-slate-100 rounded-lg"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => openBookOnDate(toISODate(anchorDate))}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700"
          >
            <CalendarPlus className="w-4 h-4" /> Book Slot
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading schedule...
        </div>
      ) : viewMode === "daily" ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            {anchorDate.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No appointments scheduled for this day.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {appointments.map((apt) => (
                <div
                  key={apt.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-bold text-emerald-700">
                      {formatTime(apt.start_time)} – {formatTime(apt.end_time)}
                    </span>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      {apt.patients?.full_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Dr. {apt.doctors?.full_name} •{" "}
                      {apt.reason || "Consultation"}
                    </p>
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : viewMode === "weekly" ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {days.map((dayObj) => {
            const iso = toISODate(dayObj);
            const dayAppts = appointments.filter(
              (a) => a.appointment_date === iso,
            );
            const isToday = iso === toISODate(new Date());

            return (
              <div
                key={iso}
                className={`bg-white rounded-2xl border p-3.5 flex flex-col min-h-[260px] ${
                  isToday
                    ? "border-emerald-500 ring-1 ring-emerald-500/30"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-slate-400">
                      {dayObj.toLocaleDateString("en-US", { weekday: "short" })}
                    </p>
                    <p
                      className={`text-base font-bold ${isToday ? "text-emerald-600" : "text-slate-900"}`}
                    >
                      {dayObj.getDate()}
                    </p>
                  </div>
                  <button
                    onClick={() => openBookOnDate(iso)}
                    className="text-xs px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600"
                    title="Book on this date"
                  >
                    +
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {dayAppts.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center pt-6">
                      Open
                    </p>
                  ) : (
                    dayAppts.map((apt) => (
                      <div
                        key={apt.id}
                        className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs"
                      >
                        <p className="font-bold text-emerald-800">
                          {formatTime(apt.start_time)}
                        </p>
                        <p className="font-semibold text-slate-900 truncate">
                          {apt.patients?.full_name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          Dr. {apt.doctors?.full_name}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Monthly Grid */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200 text-center py-2 text-xs font-semibold text-slate-500">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {days.map((dayObj) => {
              const iso = toISODate(dayObj);
              const dayAppts = appointments.filter(
                (a) => a.appointment_date === iso,
              );
              const isCurrentMonth = dayObj.getMonth() === monthIndex;

              return (
                <div
                  key={iso}
                  onClick={() => openBookOnDate(iso)}
                  className={`min-h-[105px] p-2 cursor-pointer hover:bg-slate-50 transition-colors ${
                    isCurrentMonth
                      ? "bg-white"
                      : "bg-slate-50/50 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold">
                      {dayObj.getDate()}
                    </span>
                    {dayAppts.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {dayAppts.length}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {dayAppts.slice(0, 2).map((apt) => (
                      <div
                        key={apt.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 truncate"
                      >
                        {formatTime(apt.start_time)} {apt.patients?.full_name}
                      </div>
                    ))}
                    {dayAppts.length > 2 && (
                      <p className="text-[10px] text-slate-400 pl-1">
                        +{dayAppts.length - 2} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AppointmentModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        defaultDate={selectedDateForBooking}
        onSaved={fetchSchedule}
      />
    </div>
  );
}
