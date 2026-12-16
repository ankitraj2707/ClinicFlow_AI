import { useState } from "react";
import { Bot, Send, Sparkles, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

const QUICK_PROMPTS = [
  "Summarize today's appointment schedule",
  "List patients with pending payments",
  "Draft a polite WhatsApp follow-up message for a patient",
  "Give me an operational summary of our clinic today",
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am your ClinicFlow AI Operations Assistant. Ask me to summarize schedules, look up registered patient details, review pending invoices, or draft patient messages.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const sendMessage = async (textToSend) => {
    const prompt = (textToSend || input).trim();
    if (!prompt || sending) return;

    const nextMessages = [...messages, { role: "user", content: prompt }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const { data } = await api.post("/ai/chat", {
        message: prompt,
        history: nextMessages,
      });
      setMessages([
        ...nextMessages,
        { role: "assistant", content: data.data.reply },
      ]);
    } catch (err) {
      toast.error(err.response?.data?.message || "AI Assistant request failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bot className="w-6 h-6 text-emerald-600" /> AI Clinic Assistant
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Powered by Google Gemini • Grounded in your clinic&apos;s live
            schedule and operations
          </p>
        </div>
      </div>

      {/* Medical Safety Banner */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
        <span>
          <strong>Clinical Safety Policy:</strong> ClinicFlow AI assists with
          administrative workflows, scheduling summaries, and patient
          communication drafts. It does not diagnose medical conditions or
          prescribe medications.
        </span>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            onClick={() => sendMessage(qp)}
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-emerald-500 text-xs font-medium text-slate-700 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> {qp}
          </button>
        ))}
      </div>

      {/* Chat Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col h-[480px] overflow-hidden">
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.role === "user"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-800 border border-slate-200/70"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-slate-100 text-slate-500 rounded-2xl px-4 py-2.5 text-xs animate-pulse">
                Analyzing clinic records...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3.5 border-t border-slate-100 flex gap-2.5 bg-slate-50/50"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about today's appointments, patient details, or message drafts..."
            className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-emerald-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
