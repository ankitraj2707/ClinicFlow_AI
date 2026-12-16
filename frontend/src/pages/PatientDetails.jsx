import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  FileText,
  Pill,
  Calendar,
  CreditCard,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatTime, formatINR } from "../utils/formatters";
import StatusBadge from "../components/common/StatusBadge";
import Modal from "../components/common/Modal";

export default function PatientDetails() {
  const { id } = useParams();
  const { role } = useAuth();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("records");

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [recordForm, setRecordForm] = useState({
    chief_complaint: "",
    diagnosis: "",
    treatment_plan: "",
    clinical_notes: "",
  });

  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [rxForm, setRxForm] = useState({
    name: "",
    dosage: "",
    frequency: "1-0-1 After Food",
    duration: "5 days",
    instructions: "",
  });

  const reloadPatient = useCallback(async () => {
    try {
      const { data } = await api.get(`/patients/${id}`);
      setBundle(data.data);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load patient profile",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get(`/patients/${id}`);
        if (active) setBundle(data.data);
      } catch (err) {
        if (active)
          toast.error(
            err.response?.data?.message || "Failed to load patient profile",
          );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSaveRecord = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/patients/${id}/medical-records`, recordForm);
      toast.success("Medical record saved");
      setRecordModalOpen(false);
      setRecordForm({
        chief_complaint: "",
        diagnosis: "",
        treatment_plan: "",
        clinical_notes: "",
      });
      reloadPatient();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to save medical record",
      );
    }
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/patients/${id}/prescriptions`, {
        medications: [
          {
            name: rxForm.name,
            dosage: rxForm.dosage,
            frequency: rxForm.frequency,
            duration: rxForm.duration,
          },
        ],
        instructions: rxForm.instructions,
      });
      toast.success("Prescription recorded");
      setRxModalOpen(false);
      setRxForm({
        name: "",
        dosage: "",
        frequency: "1-0-1 After Food",
        duration: "5 days",
        instructions: "",
      });
      reloadPatient();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save prescription");
    }
  };

  if (loading)
    return (
      <div className="p-8 text-sm text-slate-500">
        Loading patient profile...
      </div>
    );
  if (!bundle?.patient)
    return (
      <div className="p-8 text-sm text-rose-600">Patient record not found.</div>
    );

  const { patient, appointments, medical_records, prescriptions, payments } =
    bundle;
  const canWriteClinical = ["super_admin", "clinic_admin", "doctor"].includes(
    role,
  );

  return (
    <div className="space-y-6">
      <Link
        to="/patients"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-600"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Patients
      </Link>

      {/* Patient Summary Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-xs">
              {patient.full_name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900">
                  {patient.full_name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {patient.patient_code}
                </span>
                {patient.blood_group && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700">
                    Blood: {patient.blood_group}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1">
                {patient.age ? `${patient.age} Years` : "Age N/A"} •{" "}
                {patient.gender} • Registered{" "}
                {formatDate(patient.registration_date)}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />{" "}
                  {patient.phone}
                </span>
                {patient.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />{" "}
                    {patient.email}
                  </span>
                )}
                {patient.address && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />{" "}
                    {patient.address}
                  </span>
                )}
              </div>
            </div>
          </div>

          {canWriteClinical && (
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setRecordModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
              >
                <Plus className="w-4 h-4" /> Clinical Note
              </button>
              <button
                onClick={() => setRxModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
              >
                <Plus className="w-4 h-4" /> Prescription
              </button>
            </div>
          )}
        </div>

        {/* Baseline Medical History & Allergies */}
        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50">
            <p className="font-semibold text-slate-700 mb-1">Medical History</p>
            <p className="text-slate-600">
              {patient.medical_history || "No chronic conditions recorded."}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-rose-50/60">
            <p className="font-semibold text-rose-800 mb-1">Known Allergies</p>
            <p className="text-rose-700">
              {patient.allergies || "No known drug/food allergies."}
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50">
            <p className="font-semibold text-slate-700 mb-1">
              Reception &amp; Clinic Notes
            </p>
            <p className="text-slate-600">
              {patient.notes || "No administrative notes."}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-200 overflow-x-auto">
        {[
          {
            key: "records",
            label: `Medical Records (${medical_records.length})`,
            icon: FileText,
          },
          {
            key: "prescriptions",
            label: `Prescriptions (${prescriptions.length})`,
            icon: Pill,
          },
          {
            key: "appointments",
            label: `Appointments (${appointments.length})`,
            icon: Calendar,
          },
          {
            key: "payments",
            label: `Billing (${payments.length})`,
            icon: CreditCard,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "records" && (
        <div className="space-y-4">
          {medical_records.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No clinical consultation records added yet.
            </div>
          ) : (
            medical_records.map((rec) => (
              <div
                key={rec.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900">
                    {rec.chief_complaint}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {formatDate(rec.visit_date)} •{" "}
                    {rec.doctors?.full_name
                      ? `Dr. ${rec.doctors.full_name}`
                      : "Clinic Staff"}
                  </span>
                </div>
                {rec.diagnosis && (
                  <p className="text-sm text-slate-700">
                    <span className="font-medium">Diagnosis:</span>{" "}
                    {rec.diagnosis}
                  </p>
                )}
                {rec.treatment_plan && (
                  <p className="text-sm text-slate-700">
                    <span className="font-medium">Treatment Plan:</span>{" "}
                    {rec.treatment_plan}
                  </p>
                )}
                {rec.clinical_notes && (
                  <p className="text-xs text-slate-500">{rec.clinical_notes}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "prescriptions" && (
        <div className="space-y-4">
          {prescriptions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No prescriptions issued yet.
            </div>
          ) : (
            prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-emerald-700">
                    Issued: {formatDate(rx.issued_date)}
                  </span>
                  <span className="text-xs text-slate-500">
                    {rx.doctors?.full_name
                      ? `Dr. ${rx.doctors.full_name}`
                      : "Attending Doctor"}
                  </span>
                </div>
                <div className="space-y-2">
                  {(rx.medications || []).map((med, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-50 flex flex-wrap justify-between gap-2 text-sm"
                    >
                      <span className="font-semibold text-slate-900">
                        {med.name} ({med.dosage})
                      </span>
                      <span className="text-slate-600">
                        {med.frequency} • {med.duration}
                      </span>
                    </div>
                  ))}
                </div>
                {rx.instructions && (
                  <p className="mt-3 text-xs text-slate-600">
                    Instructions: {rx.instructions}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "appointments" && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
          {appointments.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No appointment history.
            </p>
          ) : (
            appointments.map((apt) => (
              <div
                key={apt.id}
                className="p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatDate(apt.appointment_date)} at{" "}
                    {formatTime(apt.start_time)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Dr. {apt.doctors?.full_name} •{" "}
                    {apt.reason || "General Consultation"}
                  </p>
                </div>
                <StatusBadge status={apt.status} />
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "payments" && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
          {payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No invoices recorded for this patient.
            </p>
          ) : (
            payments.map((pay) => (
              <div
                key={pay.id}
                className="p-4 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {pay.invoice_number}
                  </p>
                  <p className="text-xs text-slate-500">
                    Total: {formatINR(pay.amount)} • Paid:{" "}
                    {formatINR(pay.paid_amount)}
                  </p>
                </div>
                <StatusBadge status={pay.status} />
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal: Add Clinical Note */}
      <Modal
        isOpen={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Add Clinical Record"
      >
        <form onSubmit={handleSaveRecord} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chief Complaint *
            </label>
            <input
              required
              value={recordForm.chief_complaint}
              onChange={(e) =>
                setRecordForm({
                  ...recordForm,
                  chief_complaint: e.target.value,
                })
              }
              placeholder="Fever and throat pain for 3 days"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Diagnosis
            </label>
            <input
              value={recordForm.diagnosis}
              onChange={(e) =>
                setRecordForm({ ...recordForm, diagnosis: e.target.value })
              }
              placeholder="Acute viral pharyngitis"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Treatment Plan
            </label>
            <textarea
              rows={2}
              value={recordForm.treatment_plan}
              onChange={(e) =>
                setRecordForm({ ...recordForm, treatment_plan: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRecordModalOpen(false)}
              className="px-4 py-2 text-sm border rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-xl"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Prescription */}
      <Modal
        isOpen={rxModalOpen}
        onClose={() => setRxModalOpen(false)}
        title="Issue Prescription"
      >
        <form onSubmit={handleSavePrescription} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Medicine Name *
              </label>
              <input
                required
                value={rxForm.name}
                onChange={(e) => setRxForm({ ...rxForm, name: e.target.value })}
                placeholder="Paracetamol"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dosage *
              </label>
              <input
                required
                value={rxForm.dosage}
                onChange={(e) =>
                  setRxForm({ ...rxForm, dosage: e.target.value })
                }
                placeholder="500 mg"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Frequency *
              </label>
              <input
                required
                value={rxForm.frequency}
                onChange={(e) =>
                  setRxForm({ ...rxForm, frequency: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Duration *
              </label>
              <input
                required
                value={rxForm.duration}
                onChange={(e) =>
                  setRxForm({ ...rxForm, duration: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Instructions
            </label>
            <input
              value={rxForm.instructions}
              onChange={(e) =>
                setRxForm({ ...rxForm, instructions: e.target.value })
              }
              placeholder="Take with warm water after meals"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRxModalOpen(false)}
              className="px-4 py-2 text-sm border rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm bg-emerald-600 text-white rounded-xl"
            >
              Save Prescription
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
