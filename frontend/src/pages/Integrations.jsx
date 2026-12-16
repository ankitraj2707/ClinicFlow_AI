import { useState, useEffect } from "react";
import { Plug, CheckCircle2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";
import Modal from "../components/common/Modal";
import PageHeader from "../components/common/PageHeader";

const PROVIDER_META = {
  whatsapp: {
    title: "WhatsApp Cloud API (Meta)",
    description:
      "Send appointment confirmations, 24h reminders, follow-ups, and invoice alerts.",
    fields: [
      {
        key: "phone_number_id",
        label: "Phone Number ID",
        placeholder: "10482938472910",
      },
      {
        key: "access_token",
        label: "Permanent System User Access Token",
        placeholder: "EAABsbCS1iHgBO...",
      },
    ],
  },
  google_calendar: {
    title: "Google Calendar API",
    description:
      "Sync confirmed, rescheduled, and cancelled appointments with doctor calendars.",
    fields: [
      {
        key: "client_id",
        label: "OAuth Client ID",
        placeholder: "xxxx.apps.googleusercontent.com",
      },
      {
        key: "client_secret",
        label: "OAuth Client Secret",
        placeholder: "GOCSPX-...",
      },
      {
        key: "refresh_token",
        label: "OAuth Refresh Token",
        placeholder: "1//0g...",
      },
      {
        key: "calendar_id",
        label: "Target Calendar ID",
        placeholder: "primary",
      },
    ],
  },
  google_sheets: {
    title: "Google Sheets API",
    description:
      "Automatically append new patient registrations and daily metrics to spreadsheets.",
    fields: [
      {
        key: "spreadsheet_id",
        label: "Google Spreadsheet ID",
        placeholder: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms",
      },
    ],
  },
  gmail: {
    title: "Gmail API",
    description:
      "Dispatch automated PDF daily/weekly/monthly clinic reports to administrators.",
    fields: [
      {
        key: "sender_email",
        label: "Sender Clinic Email",
        placeholder: "reports@greenleafclinic.in",
      },
    ],
  },
  n8n: {
    title: "n8n Workflow Automation",
    description:
      "Connect outbound event webhooks and inbound automation triggers.",
    fields: [
      {
        key: "base_webhook_url",
        label: "Default n8n Webhook URL",
        placeholder: "https://n8n.yourdomain.com/webhook/clinic",
      },
    ],
  },
  gemini: {
    title: "Google Gemini AI Engine",
    description:
      "Powers the ClinicFlow AI operational assistant via backend GEMINI_API_KEY.",
    fields: [],
  },
};

export default function Integrations() {
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeProvider, setActiveProvider] = useState(null);
  const [formValues, setFormValues] = useState({});

  const loadIntegrations = async () => {
    try {
      const { data } = await api.get("/integrations");
      setIntegrations(data.data?.integrations || []);
    } catch {
      toast.error("Failed to load integrations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get("/integrations");
        if (active) setIntegrations(data.data?.integrations || []);
      } catch {
        if (active) toast.error("Failed to load integrations");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/integrations/${activeProvider}`, {
        config: formValues,
        is_connected: true,
        is_simulation_mode: false,
      });
      toast.success("Integration credentials saved & activated");
      setActiveProvider(null);
      setFormValues({});
      loadIntegrations();
    } catch {
      toast.error("Failed to update integration");
    }
  };

  const handleEnableSimulation = async (provider) => {
    try {
      await api.patch(`/integrations/${provider}`, {
        is_connected: false,
        is_simulation_mode: true,
      });
      toast.success("Switched to Development Simulation Mode");
      loadIntegrations();
    } catch {
      toast.error("Failed to update mode");
    }
  };

  if (loading)
    return (
      <div className="p-8 text-sm text-slate-500">
        Loading Integrations Hub...
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Connected Ecosystem"
        title="External Integrations"
        subtitle="Connect live API credentials or run safely in Development Simulation Mode during testing"
        icon={Plug}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {integrations.map((item) => {
          const meta = PROVIDER_META[item.provider] || {
            title: item.provider,
            description: "",
            fields: [],
          };
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xs">
                    <Plug className="w-5 h-5" />
                  </div>
                  {item.is_simulation_mode ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <AlertCircle className="w-3 h-3" /> Simulation Mode
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" /> Connected
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-slate-900 mt-3">{meta.title}</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {meta.description}
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  {item.status_message}
                </p>
              </div>

              {meta.fields.length > 0 && (
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setActiveProvider(item.provider);
                      setFormValues({});
                    }}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl"
                  >
                    Configure Keys
                  </button>
                  {!item.is_simulation_mode && (
                    <button
                      onClick={() => handleEnableSimulation(item.provider)}
                      className="py-2 px-3 border border-slate-300 text-slate-600 text-xs font-medium rounded-xl hover:bg-slate-50"
                    >
                      Simulate
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={!!activeProvider}
        onClose={() => setActiveProvider(null)}
        title={`Configure ${PROVIDER_META[activeProvider]?.title || ""}`}
        subtitle="Credentials are stored securely on the backend and never exposed to client browsers"
      >
        <form onSubmit={handleSaveConfig} className="space-y-4">
          {(PROVIDER_META[activeProvider]?.fields || []).map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {f.label}
              </label>
              <input
                required
                value={formValues[f.key] || ""}
                onChange={(e) =>
                  setFormValues({ ...formValues, [f.key]: e.target.value })
                }
                placeholder={f.placeholder}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveProvider(null)}
              className="px-4 py-2 text-sm border rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
            >
              Save &amp; Connect
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
