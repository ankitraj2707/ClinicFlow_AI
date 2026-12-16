import { useState, useEffect, useCallback } from "react";
import {
  CalendarPlus,
  CheckCircle,
  XCircle,
  Clock,
  BellRing,
  RefreshCw,
  CalendarCheck,
  UserX,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { formatDate, formatTime } from "../utils/formatters";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import { TableSkeleton } from "../components/common/SkeletonLoader";
import AppointmentModal from "../components/appointments/AppointmentModal";

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("all");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);

  const reloadAppointments = useCallback(async () => {
    try {
      const params = {};
      if (statusFilter !== "all") params.status = statusFilter;
      if (doctorFilter) params.doctor_id = doctorFilter;
      if (dateFilter) params.date = dateFilter;

      const [aptRes, docRes] = await Promise.all([
        api.get("/appointments", { params }),
        api.get("/doctors"),
      ]);
      setAppointments(aptRes.data.data || []);
      setDoctors(docRes.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load appointments");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, doctorFilter, dateFilter]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const params = {};
        if (statusFilter !== "all") params.status = statusFilter;
        if (doctorFilter) params.doctor_id = doctorFilter;
        if (dateFilter) params.date = dateFilter;

        const [aptRes, docRes] = await Promise.all([
          api.get("/appointments", { params }),
          api.get("/doctors"),
        ]);
        if (!active) return;
        setAppointments(aptRes.data.data || []);
        setDoctors(docRes.data.data || []);
      } catch (err) {
        if (active)
          toast.error(
            err.response?.data?.message || "Failed to load appointments",
          );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [statusFilter, doctorFilter, dateFilter]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.patch(`/appointments/${id}`, { status: newStatus });
      toast.success(`Appointment marked as ${newStatus.replace("_", " ")}`);
      reloadAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Status update failed");
    }
  };

  const handleSendReminder = async (id) => {
    try {
      await api.post(`/appointments/${id}/remind`);
      toast.success("WhatsApp appointment reminder dispatched");
      reloadAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send reminder");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Clinical Scheduling"
        title="Appointments"
        subtitle="Manage patient bookings, confirmations, status updates, and automated reminders"
        icon={CalendarCheck}
        actions={
          <button
            onClick={() => {
              setRescheduleTarget(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
          >
            <CalendarPlus className="w-4 h-4" />
            Book Appointment
          </button>
        }
      />

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 shadow-xs">
        <select
          value={statusFilter}
          onChange={(e) => {
            setLoading(true);
            setStatusFilter(e.target.value);
          }}
          className="px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-emerald-600"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no_show">No Show</option>
        </select>

        <select
          value={doctorFilter}
          onChange={(e) => {
            setLoading(true);
            setDoctorFilter(e.target.value);
          }}
          className="px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-emerald-600"
        >
          <option value="">All Doctors</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              Dr. {d.full_name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setLoading(true);
            setDateFilter(e.target.value);
          }}
          className="px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-emerald-600"
        />

        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setStatusFilter("all");
            setDoctorFilter("");
            setDateFilter("");
          }}
          className="px-3.5 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
        >
          Reset Filters
        </button>
      </div>

      {/* Appointments Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No appointments found"
          description="No appointments match your current filter criteria. Book a new appointment to get started."
          action={
            <button
              onClick={() => {
                setRescheduleTarget(null);
                setModalOpen(true);
              }}
              className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700"
            >
              + Book Appointment
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Date &amp; Slot</th>
                  <th className="py-3.5 px-4">Patient</th>
                  <th className="py-3.5 px-4">Doctor</th>
                  <th className="py-3.5 px-4">Calendar Sync</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {appointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">
                        {formatDate(apt.appointment_date)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatTime(apt.start_time)} –{" "}
                        {formatTime(apt.end_time)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">
                        {apt.patients?.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {apt.patients?.patient_code} • {apt.patients?.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">
                        Dr. {apt.doctors?.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {apt.doctors?.specialization}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {apt.calendar_sync_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={apt.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {apt.status === "pending" && (
                          <button
                            onClick={() =>
                              handleStatusChange(apt.id, "confirmed")
                            }
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                            title="Confirm Appointment"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {["pending", "confirmed"].includes(apt.status) && (
                          <>
                            <button
                              onClick={() =>
                                handleStatusChange(apt.id, "completed")
                              }
                              className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-50"
                              title="Mark Completed"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setRescheduleTarget(apt);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                              title="Reschedule"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleSendReminder(apt.id)}
                              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50"
                              title="Send WhatsApp Reminder"
                            >
                              <BellRing className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleStatusChange(apt.id, "no_show")
                              }
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                              title="Mark No Show"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() =>
                                handleStatusChange(apt.id, "cancelled")
                              }
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              title="Cancel Appointment"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AppointmentModal
        key={rescheduleTarget?.id || (modalOpen ? "new" : "closed")}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        existingAppointment={rescheduleTarget}
        onSaved={reloadAppointments}
      />
    </div>
  );
}
