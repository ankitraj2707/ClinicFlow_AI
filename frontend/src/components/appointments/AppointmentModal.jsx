import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import Modal from "../common/Modal";
import { formatTime } from "../../utils/formatters";

export default function AppointmentModal({
  isOpen,
  onClose,
  onSaved,
  existingAppointment = null,
  defaultDate = null,
}) {
  const todayStr = new Date().toISOString().split("T")[0];

  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(() => ({
    patient_id: existingAppointment?.patient_id || "",
    doctor_id: existingAppointment?.doctor_id || "",
    appointment_date:
      existingAppointment?.appointment_date || defaultDate || todayStr,
    start_time: existingAppointment?.start_time?.slice(0, 5) || "",
    end_time: existingAppointment?.end_time?.slice(0, 5) || "",
    status: existingAppointment?.status || "confirmed",
    reason: existingAppointment?.reason || "",
    notes: existingAppointment?.notes || "",
  }));

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    (async () => {
      try {
        const [ptRes, docRes] = await Promise.all([
          api.get("/patients", { params: { limit: 100 } }),
          api.get("/doctors"),
        ]);
        if (!active) return;
        setPatients(ptRes.data.data || []);
        setDoctors(docRes.data.data || []);
      } catch {
        if (active) toast.error("Failed to load patients or doctors");
      }
    })();
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !form.doctor_id || !form.appointment_date) return;

    let active = true;
    (async () => {
      setLoadingSlots(true);
      try {
        const { data } = await api.get(
          `/doctors/${form.doctor_id}/available-slots`,
          {
            params: { date: form.appointment_date },
          },
        );
        if (active) setSlots(data.data || []);
      } catch {
        if (active) setSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen, form.doctor_id, form.appointment_date]);

  const handleSelectSlot = (slot) => {
    setForm((prev) => ({
      ...prev,
      start_time: slot.start_time,
      end_time: slot.end_time,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.start_time || !form.end_time) {
      toast.error("Please select an available time slot");
      return;
    }

    setSubmitting(true);
    try {
      if (existingAppointment) {
        await api.patch(`/appointments/${existingAppointment.id}`, {
          doctor_id: form.doctor_id,
          appointment_date: form.appointment_date,
          start_time: form.start_time,
          end_time: form.end_time,
          status: form.status,
          reason: form.reason,
          notes: form.notes,
        });
        toast.success("Appointment rescheduled & synced");
      } else {
        await api.post("/appointments", form);
        toast.success("Appointment booked successfully");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save appointment");
    } finally {
      setSubmitting(false);
    }
  };

  const displayedSlots = form.doctor_id && form.appointment_date ? slots : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        existingAppointment ? "Reschedule Appointment" : "Book New Appointment"
      }
      subtitle="Double-booking is automatically prevented per doctor and time slot"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Patient *
            </label>
            <select
              required
              disabled={!!existingAppointment}
              value={form.patient_id}
              onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white disabled:bg-slate-100 focus:outline-none focus:border-emerald-600"
            >
              <option value="">Select Patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.patient_code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assign Doctor *
            </label>
            <select
              required
              value={form.doctor_id}
              onChange={(e) =>
                setForm({
                  ...form,
                  doctor_id: e.target.value,
                  start_time: "",
                  end_time: "",
                })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-emerald-600"
            >
              <option value="">Select Doctor...</option>
              {doctors
                .filter((d) => d.is_active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    Dr. {d.full_name} — {d.specialization}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Appointment Date *
            </label>
            <input
              type="date"
              required
              value={form.appointment_date}
              onChange={(e) =>
                setForm({
                  ...form,
                  appointment_date: e.target.value,
                  start_time: "",
                  end_time: "",
                })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Initial Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-emerald-600"
            >
              <option value="confirmed">
                Confirmed (Triggers WhatsApp & Calendar)
              </option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Available Time Slots *
          </label>
          {!form.doctor_id ? (
            <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
              Select a doctor and date to view open consultation slots.
            </p>
          ) : loadingSlots ? (
            <p className="text-xs text-slate-500 p-3">
              Checking doctor schedule...
            </p>
          ) : displayedSlots.length === 0 ? (
            <p className="text-xs text-amber-700 p-3 rounded-xl bg-amber-50 border border-amber-200">
              No configured slots returned for this doctor.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-44 overflow-y-auto p-1">
              {displayedSlots.map((slot) => {
                const isSelected = form.start_time === slot.start_time;
                const isCurrentSlot =
                  existingAppointment &&
                  existingAppointment.appointment_date ===
                    form.appointment_date &&
                  existingAppointment.start_time.slice(0, 5) ===
                    slot.start_time;
                const isAvailable = slot.available || isCurrentSlot;

                return (
                  <button
                    key={slot.start_time}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleSelectSlot(slot)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition-colors ${
                      isSelected
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : isAvailable
                          ? "bg-white text-slate-700 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50"
                          : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through"
                    }`}
                  >
                    {formatTime(slot.start_time)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Reason for Visit
          </label>
          <input
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="General checkup, follow-up, lab review..."
            className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : existingAppointment
                ? "Save Reschedule"
                : "Book Appointment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
