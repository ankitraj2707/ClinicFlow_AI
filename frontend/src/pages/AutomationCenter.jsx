import { useState, useEffect } from "react";
import { Play, Save, RefreshCw, Send, Workflow } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import StatusBadge from "../components/common/StatusBadge";
import PageHeader from "../components/common/PageHeader";

export default function AutomationCenter() {
  const [workflows, setWorkflows] = useState([]);
  const [logs, setLogs] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [notifLogs, setNotifLogs] = useState([]);
  const [webhookEdits, setWebhookEdits] = useState({});
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [wfRes, tplRes, notifRes] = await Promise.all([
        api.get("/automations"),
        api.get("/notifications/templates"),
        api.get("/notifications"),
      ]);
      const wfList = wfRes.data.data?.workflows || [];
      setWorkflows(wfList);
      setLogs(wfRes.data.data?.logs || []);
      setTemplates(tplRes.data.data || []);
      setNotifLogs(notifRes.data.data || []);

      const initialHooks = {};
      wfList.forEach((w) => {
        initialHooks[w.id] = w.n8n_webhook_url || "";
      });
      setWebhookEdits(initialHooks);
    } catch {
      toast.error("Failed to load automation workflows");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [wfRes, tplRes, notifRes] = await Promise.all([
          api.get("/automations"),
          api.get("/notifications/templates"),
          api.get("/notifications"),
        ]);
        if (!active) return;
        const wfList = wfRes.data.data?.workflows || [];
        setWorkflows(wfList);
        setLogs(wfRes.data.data?.logs || []);
        setTemplates(tplRes.data.data || []);
        setNotifLogs(notifRes.data.data || []);

        const initialHooks = {};
        wfList.forEach((w) => {
          initialHooks[w.id] = w.n8n_webhook_url || "";
        });
        setWebhookEdits(initialHooks);
      } catch {
        if (active) toast.error("Failed to load automation workflows");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleWorkflow = async (wf) => {
    try {
      await api.patch(`/automations/${wf.id}`, { is_active: !wf.is_active });
      toast.success(`${wf.name} ${!wf.is_active ? "enabled" : "paused"}`);
      loadAll();
    } catch {
      toast.error("Failed to toggle workflow");
    }
  };

  const handleSaveWebhook = async (wfId) => {
    try {
      await api.patch(`/automations/${wfId}`, {
        n8n_webhook_url: webhookEdits[wfId] || null,
      });
      toast.success("n8n webhook endpoint saved");
      loadAll();
    } catch {
      toast.error("Failed to save webhook URL");
    }
  };

  const handleRunTest = async (wfId) => {
    try {
      await api.post(`/automations/${wfId}/test`);
      toast.success("Test automation triggered");
      loadAll();
    } catch {
      toast.error("Test execution failed");
    }
  };

  const handleRetryNotif = async (notifId) => {
    try {
      await api.post(`/notifications/${notifId}/retry`);
      toast.success("Message retry dispatched");
      loadAll();
    } catch {
      toast.error("Retry failed");
    }
  };

  if (loading)
    return (
      <div className="p-8 text-sm text-slate-500">
        Loading Automation Engine...
      </div>
    );

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Event-Driven Engine"
        title="Automation Workflow Center"
        subtitle="Configure event-driven clinic workflows, n8n webhook triggers, and WhatsApp message templates"
        icon={Workflow}
      />

      {/* 8 Clinic Workflows Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {workflows.map((wf) => (
          <div
            key={wf.id}
            className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">{wf.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {wf.description}
                  </p>
                </div>
                <button
                  onClick={() => handleToggleWorkflow(wf)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    wf.is_active
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {wf.is_active ? "Active" : "Inactive"}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                <span>
                  Success:{" "}
                  <strong className="text-emerald-700">
                    {wf.success_count}
                  </strong>
                </span>
                <span>
                  Failures:{" "}
                  <strong className="text-rose-600">{wf.failure_count}</strong>
                </span>
                <span>
                  Last Run:{" "}
                  {wf.last_executed_at
                    ? new Date(wf.last_executed_at).toLocaleString("en-IN")
                    : "Never"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <label className="block text-[11px] font-semibold text-slate-500 uppercase">
                n8n Outbound Webhook URL (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={webhookEdits[wf.id] || ""}
                  onChange={(e) =>
                    setWebhookEdits({
                      ...webhookEdits,
                      [wf.id]: e.target.value,
                    })
                  }
                  placeholder="https://your-n8n.instance/webhook/..."
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-xl text-xs"
                />
                <button
                  onClick={() => handleSaveWebhook(wf.id)}
                  className="p-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
                  title="Save Webhook URL"
                >
                  <Save className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleRunTest(wf.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                >
                  <Play className="w-3.5 h-3.5" /> Test
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* WhatsApp Message Templates & Delivery Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            WhatsApp Message Templates
          </h2>
          <div className="space-y-3">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900">
                    {tpl.name}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700">
                    {tpl.slug}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {tpl.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            WhatsApp Delivery &amp; Execution History
          </h2>
          <div className="space-y-3 max-h-[420px] overflow-y-auto">
            {notifLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No messages sent yet.</p>
            ) : (
              notifLogs.map((n) => (
                <div
                  key={n.id}
                  className="p-3.5 rounded-xl border border-slate-100 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Send className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-900">
                        {n.recipient}
                      </span>
                      <StatusBadge status={n.status} />
                    </div>
                    <p className="text-xs text-slate-600">{n.message_body}</p>
                    {n.error_message && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {n.error_message}
                      </p>
                    )}
                  </div>
                  {n.status === "failed" && (
                    <button
                      onClick={() => handleRetryNotif(n.id)}
                      className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 shrink-0"
                      title="Retry Delivery"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Automation Execution Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-3">
          Workflow Execution Audit Logs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2.5 px-3">Workflow</th>
                <th className="py-2.5 px-3">Trigger Event</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Duration</th>
                <th className="py-2.5 px-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    {l.automation_workflows?.name}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {l.trigger_event}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">
                    {l.execution_time_ms} ms
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">
                    {new Date(l.created_at).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
