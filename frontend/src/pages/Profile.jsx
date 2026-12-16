import { useState } from "react";
import { User } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatRoleLabel } from "../utils/formatters";
import PageHeader from "../components/common/PageHeader";

function ProfileForm({ profile, role, clinic, refreshUser }) {
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch("/auth/profile", { full_name: fullName, phone });
      await refreshUser();
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs"
    >
      <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-900 flex justify-between">
        <span>
          Active Clinic: <strong>{clinic?.name}</strong>
        </span>
        <span>
          Role: <strong>{formatRoleLabel(role)}</strong>
        </span>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Full Name
        </label>
        <input
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Email (Read-Only)
        </label>
        <input
          disabled
          value={profile?.email || ""}
          className="w-full px-3.5 py-2 border border-slate-200 bg-slate-100 rounded-xl text-sm text-slate-500"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Phone Number
        </label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { profile, role, clinic, refreshUser } = useAuth();

  return (
    <div className="max-w-xl space-y-6">
      <PageHeader
        badge="Account Preferences"
        title="My Profile"
        subtitle="Manage your personal account information"
        icon={User}
      />

      <ProfileForm
        key={profile?.id || "loading"}
        profile={profile}
        role={role}
        clinic={clinic}
        refreshUser={refreshUser}
      />
    </div>
  );
}
