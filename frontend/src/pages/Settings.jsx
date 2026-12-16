import { useState, useEffect } from "react";
import { UserPlus, Settings as SettingsIcon } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { formatRoleLabel } from "../utils/formatters";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";

export default function Settings() {
  const [clinicForm, setClinicForm] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    state: "",
  });
  const [settingsForm, setSettingsForm] = useState({
    open_time: "09:00",
    close_time: "19:00",
    slot_duration_minutes: 30,
    reminder_hours_before: 24,
  });
  const [staff, setStaff] = useState([]);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [newStaff, setNewStaff] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    role: "receptionist",
    specialization: "",
    consultation_fee: 500,
  });

  const loadSettingsAndStaff = async () => {
    try {
      const [intRes, staffRes] = await Promise.all([
        api.get("/integrations"),
        api.get("/auth/staff"),
      ]);
      const c = intRes.data.data?.clinic || {};
      const s = intRes.data.data?.settings || {};
      setClinicForm({
        name: c.name || "",
        phone: c.phone || "",
        address: c.address || "",
        city: c.city || "",
        state: c.state || "",
      });
      setSettingsForm({
        open_time: (s.open_time || "09:00:00").slice(0, 5),
        close_time: (s.close_time || "19:00:00").slice(0, 5),
        slot_duration_minutes: s.slot_duration_minutes || 30,
        reminder_hours_before: s.reminder_hours_before || 24,
      });
      setStaff(staffRes.data.data || []);
    } catch {
      toast.error("Failed to load clinic settings");
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [intRes, staffRes] = await Promise.all([
          api.get("/integrations"),
          api.get("/auth/staff"),
        ]);
        if (!active) return;
        const c = intRes.data.data?.clinic || {};
        const s = intRes.data.data?.settings || {};
        setClinicForm({
          name: c.name || "",
          phone: c.phone || "",
          address: c.address || "",
          city: c.city || "",
          state: c.state || "",
        });
        setSettingsForm({
          open_time: (s.open_time || "09:00:00").slice(0, 5),
          close_time: (s.close_time || "19:00:00").slice(0, 5),
          slot_duration_minutes: s.slot_duration_minutes || 30,
          reminder_hours_before: s.reminder_hours_before || 24,
        });
        setStaff(staffRes.data.data || []);
      } catch {
        if (active) toast.error("Failed to load clinic settings");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.patch("/integrations/clinic/settings", {
        clinic: clinicForm,
        settings: settingsForm,
      });
      toast.success("Clinic settings updated");
    } catch {
      toast.error("Failed to save settings");
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post("/auth/staff", newStaff);
      toast.success("Staff account created");
      setStaffModalOpen(false);
      setNewStaff({
        full_name: "",
        email: "",
        password: "",
        phone: "",
        role: "receptionist",
        specialization: "",
        consultation_fee: 500,
      });
      loadSettingsAndStaff();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to create staff member",
      );
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <PageHeader
        badge="Workspace Administration"
        title="Clinic Settings & Staff Access"
        subtitle="Manage clinic profile, consultation slot defaults, and role-based team accounts"
        icon={SettingsIcon}
      />

      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs"
      >
        <h2 className="text-base font-bold text-slate-900">
          General Clinic Configuration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Clinic Name
            </label>
            <input
              value={clinicForm.name}
              onChange={(e) =>
                setClinicForm({ ...clinicForm, name: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Phone
            </label>
            <input
              value={clinicForm.phone}
              onChange={(e) =>
                setClinicForm({ ...clinicForm, phone: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Slot Duration (Minutes)
            </label>
            <input
              type="number"
              min="10"
              max="120"
              value={settingsForm.slot_duration_minutes}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  slot_duration_minutes: Number(e.target.value),
                })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reminder Lead Time (Hours)
            </label>
            <input
              type="number"
              min="1"
              max="72"
              value={settingsForm.reminder_hours_before}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  reminder_hours_before: Number(e.target.value),
                })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700"
          >
            Save Configuration
          </button>
        </div>
      </form>

      {/* Staff & Role Management */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Team Members &amp; RBAC Roles
            </h2>
            <p className="text-xs text-slate-500">
              Create logins for Clinic Admins, Doctors, and Receptionists
            </p>
          </div>
          <button
            onClick={() => setStaffModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl hover:bg-emerald-700"
          >
            <UserPlus className="w-4 h-4" /> Add Staff Account
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {staff.map((m) => (
            <div key={m.id} className="py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {m.profiles?.full_name}
                </p>
                <p className="text-xs text-slate-500">{m.profiles?.email}</p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {formatRoleLabel(m.role)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Modal
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title="Create Staff User Account"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              required
              value={newStaff.full_name}
              onChange={(e) =>
                setNewStaff({ ...newStaff, full_name: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={newStaff.email}
                onChange={(e) =>
                  setNewStaff({ ...newStaff, email: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password *
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={newStaff.password}
                onChange={(e) =>
                  setNewStaff({ ...newStaff, password: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Role *
            </label>
            <select
              value={newStaff.role}
              onChange={(e) =>
                setNewStaff({ ...newStaff, role: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"
            >
              <option value="receptionist">Receptionist</option>
              <option value="doctor">Doctor</option>
              <option value="clinic_admin">Clinic Admin</option>
            </select>
          </div>
          {newStaff.role === "doctor" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Specialization *
                </label>
                <input
                  required
                  value={newStaff.specialization}
                  onChange={(e) =>
                    setNewStaff({ ...newStaff, specialization: e.target.value })
                  }
                  placeholder="Dermatologist"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Consultation Fee (INR)
                </label>
                <input
                  type="number"
                  value={newStaff.consultation_fee}
                  onChange={(e) =>
                    setNewStaff({
                      ...newStaff,
                      consultation_fee: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setStaffModalOpen(false)}
              className="px-4 py-2 text-sm border rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
            >
              Create User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
