import { useState, useEffect } from "react";
import { Stethoscope, Plus, Clock, IndianRupee, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatINR, formatTime } from "../utils/formatters";
import Modal from "../components/common/Modal";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";

export default function Doctors() {
  const { role } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    specialization: "",
    qualification: "",
    experience_years: 5,
    consultation_fee: 500,
    phone: "",
    email: "",
    start_time: "09:00",
    end_time: "17:00",
  });

  const loadDoctors = async () => {
    try {
      const { data } = await api.get("/doctors");
      setDoctors(data.data || []);
    } catch {
      toast.error("Failed to load doctors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get("/doctors");
        if (active) setDoctors(data.data || []);
      } catch {
        if (active) toast.error("Failed to load doctors");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    try {
      await api.post("/doctors", form);
      toast.success("Doctor added to clinic roster");
      setModalOpen(false);
      setForm({
        full_name: "",
        specialization: "",
        qualification: "",
        experience_years: 5,
        consultation_fee: 500,
        phone: "",
        email: "",
        start_time: "09:00",
        end_time: "17:00",
      });
      loadDoctors();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add doctor");
    }
  };

  const handleDeleteDoctor = async (id) => {
    try {
      await api.delete(`/doctors/${id}`);
      toast.success("Doctor removed");
      loadDoctors();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Cannot remove doctor with existing appointments",
      );
    }
  };

  const canManage = ["super_admin", "clinic_admin"].includes(role);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Medical Roster"
        title="Doctors & Specialists"
        subtitle="Manage medical practitioners, consultation fees, and shift availability"
        icon={Stethoscope}
        actions={
          canManage && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Doctor
            </button>
          )
        }
      />

      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading doctors...</div>
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors configured yet"
          description="Add your clinic's doctors so receptionists can book time-slotted appointments."
          action={
            canManage && (
              <button
                onClick={() => setModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl"
              >
                + Add First Doctor
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-lg flex items-center justify-center shadow-xs">
                      {doc.full_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Dr. {doc.full_name}
                      </h3>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold">
                        {doc.specialization}
                      </span>
                    </div>
                  </div>
                  {canManage && (
                    <button
                      onClick={() => handleDeleteDoctor(doc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                      title="Remove Doctor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  {doc.qualification && (
                    <p>
                      Qualification:{" "}
                      <strong className="text-slate-800">
                        {doc.qualification}
                      </strong>{" "}
                      ({doc.experience_years} yrs exp)
                    </p>
                  )}
                  <p className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Shift: {formatTime(doc.start_time)} –{" "}
                    {formatTime(doc.end_time)}
                  </p>
                  <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                    Consultation Fee: {formatINR(doc.consultation_fee)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Doctor to Roster"
      >
        <form onSubmit={handleCreateDoctor} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name (without Dr.) *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                placeholder="Ananya Verma"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Specialization *
              </label>
              <input
                required
                value={form.specialization}
                onChange={(e) =>
                  setForm({ ...form, specialization: e.target.value })
                }
                placeholder="Cardiologist / General Physician"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Qualification
              </label>
              <input
                value={form.qualification}
                onChange={(e) =>
                  setForm({ ...form, qualification: e.target.value })
                }
                placeholder="MBBS, MD"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Experience (Yrs)
              </label>
              <input
                type="number"
                value={form.experience_years}
                onChange={(e) =>
                  setForm({ ...form, experience_years: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fee (INR) *
              </label>
              <input
                type="number"
                required
                value={form.consultation_fee}
                onChange={(e) =>
                  setForm({ ...form, consultation_fee: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shift Start *
              </label>
              <input
                type="time"
                required
                value={form.start_time}
                onChange={(e) =>
                  setForm({ ...form, start_time: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shift End *
              </label>
              <input
                type="time"
                required
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm border rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
            >
              Save Doctor
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
