import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  IndianRupee,
  BellRing,
  CheckCircle,
  Receipt,
  CreditCard,
  Wallet,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import toast from "react-hot-toast";
import api from "../services/api";
import { formatINR, formatDate } from "../utils/formatters";
import StatusBadge from "../components/common/StatusBadge";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";

const BAR_COLORS = ["#059669", "#0d9488", "#0284c7", "#10b981", "#14b8a6"];

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [doctorWiseRevenue, setDoctorWiseRevenue] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState(null);

  const [form, setForm] = useState({
    patient_id: "",
    doctor_id: "",
    amount: 500,
    paid_amount: 500,
    payment_method: "upi",
    transaction_reference: "",
    notes: "",
  });

  const reloadData = useCallback(async () => {
    try {
      const [payRes, ptRes, docRes] = await Promise.all([
        api.get("/payments", { params: { status: statusFilter } }),
        api.get("/patients", { params: { limit: 100 } }),
        api.get("/doctors"),
      ]);
      setPayments(payRes.data.data?.payments || []);
      setDoctorWiseRevenue(payRes.data.data?.doctorWiseRevenue || []);
      setPatients(ptRes.data.data || []);
      setDoctors(docRes.data.data || []);
    } catch {
      toast.error("Failed to load payment records");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [payRes, ptRes, docRes] = await Promise.all([
          api.get("/payments", { params: { status: statusFilter } }),
          api.get("/patients", { params: { limit: 100 } }),
          api.get("/doctors"),
        ]);
        if (!active) return;
        setPayments(payRes.data.data?.payments || []);
        setDoctorWiseRevenue(payRes.data.data?.doctorWiseRevenue || []);
        setPatients(ptRes.data.data || []);
        setDoctors(docRes.data.data || []);
      } catch {
        if (active) toast.error("Failed to load payment records");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      await api.post("/payments", {
        ...form,
        doctor_id: form.doctor_id || null,
        amount: Number(form.amount),
        paid_amount: Number(form.paid_amount),
      });
      toast.success("Invoice & payment recorded");
      setCreateOpen(false);
      setLoading(true);
      reloadData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record payment");
    }
  };

  const handleMarkPaid = async (pay) => {
    try {
      await api.patch(`/payments/${pay.id}`, {
        paid_amount: Number(pay.amount),
        status: "paid",
      });
      toast.success(`Invoice ${pay.invoice_number} marked as Paid`);
      setLoading(true);
      reloadData();
    } catch {
      toast.error("Failed to update payment status");
    }
  };

  const handleSendPaymentReminder = async (id) => {
    try {
      await api.post(`/payments/${id}/remind`);
      toast.success("WhatsApp payment reminder sent");
    } catch {
      toast.error("Failed to dispatch reminder");
    }
  };

  const totalCollected = payments
    .filter((p) => p.status !== "refunded")
    .reduce((acc, p) => acc + Number(p.paid_amount || 0), 0);

  const totalPending = payments
    .filter((p) => ["pending", "partially_paid"].includes(p.status))
    .reduce(
      (acc, p) => acc + (Number(p.amount) - Number(p.paid_amount || 0)),
      0,
    );

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Billing & Financial Ledger"
        title="Revenue & Payments (INR)"
        subtitle="Track consultation fees, pending patient dues, digital receipts, and doctor-wise earnings"
        icon={CreditCard}
        actions={
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" /> Record Payment
          </button>
        }
      />

      {/* Summary & Doctor-Wise Revenue Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                Collected Revenue
              </p>
              <Wallet className="w-5 h-5 text-emerald-200" />
            </div>
            <p className="text-3xl font-extrabold mt-2 tracking-tight">
              {formatINR(totalCollected)}
            </p>
            <p className="text-xs text-emerald-100/80 mt-1">
              Settled across {payments.length} invoices
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Outstanding Dues
              </p>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
                Pending
              </span>
            </div>
            <p className="text-2xl font-extrabold text-amber-600 mt-2">
              {formatINR(totalPending)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Eligible for automated WhatsApp reminders
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Doctor-Wise Revenue Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                Collected fees segmented by consulting practitioner
              </p>
            </div>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={doctorWiseRevenue}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="doctor"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <Tooltip
                  formatter={(v) => [formatINR(v), "Revenue"]}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {doctorWiseRevenue.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={BAR_COLORS[index % BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {["all", "paid", "pending", "partially_paid", "refunded"].map((st) => (
          <button
            key={st}
            onClick={() => {
              setLoading(true);
              setStatusFilter(st);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors ${
              statusFilter === st
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {st.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Patient</th>
                <th className="py-3.5 px-4">Doctor</th>
                <th className="py-3.5 px-4">Total / Paid</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Loading transactions...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    No payment records found.
                  </td>
                </tr>
              ) : (
                payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800">
                      {pay.invoice_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">
                        {pay.patients?.full_name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatDate(pay.created_at)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {pay.doctors?.full_name
                        ? `Dr. ${pay.doctors.full_name}`
                        : "General"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900">
                        {formatINR(pay.amount)}
                      </span>
                      <span className="text-xs text-emerald-700 block">
                        Paid: {formatINR(pay.paid_amount)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 uppercase text-xs text-slate-600">
                      {pay.payment_method}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={pay.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setReceiptTarget(pay)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50"
                          title="View Receipt"
                        >
                          <Receipt className="w-4 h-4" />
                        </button>
                        {["pending", "partially_paid"].includes(pay.status) && (
                          <>
                            <button
                              onClick={() => handleMarkPaid(pay)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                              title="Mark Full Paid"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleSendPaymentReminder(pay.id)}
                              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50"
                              title="Send WhatsApp Payment Reminder"
                            >
                              <BellRing className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Payment Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Record Patient Payment (INR)"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Patient *
            </label>
            <select
              required
              value={form.patient_id}
              onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"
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
              Consulting Doctor (Optional)
            </label>
            <select
              value={form.doctor_id}
              onChange={(e) => {
                const doc = doctors.find((d) => d.id === e.target.value);
                setForm({
                  ...form,
                  doctor_id: e.target.value,
                  ...(doc
                    ? {
                        amount: doc.consultation_fee,
                        paid_amount: doc.consultation_fee,
                      }
                    : {}),
                });
              }}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"
            >
              <option value="">General Clinic Billing</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  Dr. {d.full_name} ({formatINR(d.consultation_fee)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Total Bill (INR) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount Paid Now (INR) *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.paid_amount}
                onChange={(e) =>
                  setForm({ ...form, paid_amount: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={form.payment_method}
                onChange={(e) =>
                  setForm({ ...form, payment_method: e.target.value })
                }
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"
              >
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Transaction Ref / UTR
              </label>
              <input
                value={form.transaction_reference}
                onChange={(e) =>
                  setForm({ ...form, transaction_reference: e.target.value })
                }
                placeholder="UPI Ref #..."
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm border rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
            >
              Generate Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Receipt Modal */}
      <Modal
        isOpen={!!receiptTarget}
        onClose={() => setReceiptTarget(null)}
        title={`Payment Receipt — ${receiptTarget?.invoice_number}`}
      >
        {receiptTarget && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <span className="font-semibold text-slate-900">
                  {receiptTarget.patients?.full_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{formatDate(receiptTarget.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Billed:</span>
                <span className="font-semibold">
                  {formatINR(receiptTarget.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid:</span>
                <span className="font-bold text-emerald-700">
                  {formatINR(receiptTarget.paid_amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <StatusBadge status={receiptTarget.status} />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-xl"
              >
                <IndianRupee className="w-3.5 h-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
