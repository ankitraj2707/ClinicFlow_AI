import { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  UserPlus,
  Search,
  Eye,
  Edit2,
  Trash2,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatDate } from "../utils/formatters";
import PatientFormModal from "../components/patients/PatientFormModal";
import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import PageHeader from "../components/common/PageHeader";
import { TableSkeleton } from "../components/common/SkeletonLoader";

export default function Patients() {
  const { role } = useAuth();
  const [searchParams] = useSearchParams();

  const [patients, setPatients] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [gender, setGender] = useState("all");
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPatients = useCallback(
    async (page = 1) => {
      try {
        const { data } = await api.get("/patients", {
          params: { search, gender, page, limit: 10 },
        });
        setPatients(data.data || []);
        setMeta(data.meta || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load patients");
      } finally {
        setLoading(false);
      }
    },
    [search, gender],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      fetchPatients(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchPatients]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/patients/${deleteTarget.id}`);
      toast.success("Patient removed");
      setDeleteTarget(null);
      setLoading(true);
      fetchPatients(meta.page);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete patient");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Patient Registry"
        title="Patients Directory"
        subtitle={`${meta.total} registered patients across your clinic`}
        icon={Users}
        actions={
          <button
            onClick={() => {
              setEditingPatient(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Add New Patient
          </button>
        }
      />

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient name, ID (e.g. PAT-1001), phone, or email..."
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-emerald-600"
          />
        </div>
        <select
          value={gender}
          onChange={(e) => setGender(e.target.value)}
          className="px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:border-emerald-600"
        >
          <option value="all">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {/* Patient Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients found"
          description="Register your first patient or adjust your search filters to view records."
          action={
            <button
              onClick={() => {
                setEditingPatient(null);
                setFormOpen(true);
              }}
              className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-xl hover:bg-emerald-700"
            >
              + Register Patient
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Patient ID</th>
                  <th className="py-3.5 px-4">Full Name</th>
                  <th className="py-3.5 px-4">Age / Gender</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Registered</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {patients.map((pt) => (
                  <tr
                    key={pt.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-emerald-700">
                      {pt.patient_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/patients/${pt.id}`}
                        className="font-semibold text-slate-900 hover:text-emerald-600"
                      >
                        {pt.full_name}
                      </Link>
                      {pt.blood_group && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 rounded">
                          {pt.blood_group}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {pt.age ? `${pt.age} yrs` : "—"} • {pt.gender}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-800">{pt.phone}</p>
                      {pt.email && (
                        <p className="text-xs text-slate-400">{pt.email}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {formatDate(pt.registration_date)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/patients/${pt.id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => {
                            setEditingPatient(pt);
                            setFormOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                          title="Edit Patient"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {["super_admin", "clinic_admin"].includes(role) && (
                          <button
                            onClick={() => setDeleteTarget(pt)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            title="Delete Patient"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={meta.page <= 1}
                  onClick={() => {
                    setLoading(true);
                    fetchPatients(meta.page - 1);
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => {
                    setLoading(true);
                    fetchPatients(meta.page + 1);
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <PatientFormModal
        key={editingPatient?.id || (formOpen ? "new" : "closed")}
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        patient={editingPatient}
        onSaved={() => {
          setLoading(true);
          fetchPatients(meta.page);
        }}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Patient Record"
        message={`Are you sure you want to permanently remove ${deleteTarget?.full_name} (${deleteTarget?.patient_code}) and their associated clinical history?`}
        confirmText="Delete Patient"
      />
    </div>
  );
}
