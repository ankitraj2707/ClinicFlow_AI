import { useState, useRef, useEffect } from "react";
import { Send, X, Bot, Sparkles, ShieldAlert, Minimize2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const QUICK_PROMPTS = [
  "Summarize today's schedule",
  "List pending patient dues",
  "Draft follow-up message",
  "Clinic operations overview",
];

export default function FloatingAIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi! I am your ClinicFlow AI Operations Assistant. How can I help with your schedule, patient records, or invoices today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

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
    <div className="fixed bottom-6 right-6 z-50 font-sans flex flex-col items-end">
      {/* Expanded Chat Window */}
      {isOpen && (
        <div className="mb-4 w-[380px] sm:w-[420px] h-[540px] bg-white rounded-2xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 p-4 text-white flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500 overflow-hidden flex items-center justify-center p-0.5 border border-emerald-400/30">
                {!imgError ? (
                  <img
                    src="/ai-assistant-icon.png"
                    alt="ClinicFlow AI Assistant"
                    className="w-full h-full object-cover rounded-lg"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <Bot className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight">
                  ClinicFlow AI
                </h3>
                <p className="text-[10px] text-emerald-300 font-medium">
                  Operations Assistant • Grounded
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
              title="Minimize"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Safety Notice */}
          <div className="px-3.5 py-2 bg-amber-50/80 border-b border-amber-100 flex items-start gap-2 text-[10px] text-amber-800 shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Administrative and operational support. No medical prescriptions
              or diagnosis.
            </span>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-wrap leading-relaxed ${
                    msg.role === "user"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-white text-slate-800 border border-slate-200/80 shadow-2xs"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 text-slate-400 rounded-2xl px-3.5 py-2 text-xs animate-pulse">
                  Analyzing clinical records...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Prompt Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto whitespace-nowrap shrink-0">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                onClick={() => sendMessage(qp)}
                disabled={sending}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-[10px] font-medium text-slate-600 transition-colors shrink-0"
              >
                <Sparkles className="w-3 h-3 text-emerald-600" /> {qp}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-100 flex gap-2 bg-white shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about today's schedule, patient dues..."
              className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center disabled:opacity-40 shadow-xs shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative group w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-lg hover:shadow-emerald-600/30 transition-all duration-200 hover:scale-105 active:scale-95 overflow-hidden"
        title="ClinicFlow AI Assistant"
      >
        {isOpen ? (
          <X className="w-6 h-6 stroke-[2.5] relative z-10" />
        ) : (
          <div className="relative w-full h-full p-1.5 flex items-center justify-center">
            {!imgError ? (
              <img
                src="/ai-assistant-icon.png"
                alt="AI Assistant"
                className="w-full h-full object-cover rounded-full"
                onError={() => setImgError(true)}
              />
            ) : (
              <Bot className="w-6 h-6 text-white" />
            )}
            {/* Live Notification Dot */}
            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-emerald-400 border-2 border-emerald-600 rounded-full animate-ping" />
            <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-emerald-400 border-2 border-emerald-600 rounded-full" />
          </div>
        )}
      </button>
    </div>
  );
}
