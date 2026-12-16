import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  CalendarCheck2,
  Workflow,
  Sparkles,
  Bot,
  MessageSquare,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Successfully signed in!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 font-sans selection:bg-emerald-500 selection:text-white">
      {/* Left Column: Visual Brand & Telemetry Showcase (Hidden on Mobile/Small Screens) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-emerald-950 overflow-hidden items-center justify-center p-12 text-white border-r border-emerald-800">
        {/* Abstract Background Gradients & Mesh */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.2),transparent_50%)]" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-emerald-700/20 rounded-full blur-3xl" />
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-teal-600/10 rounded-full blur-3xl animate-pulse" />

        {/* Decorative Grid SVG Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Content Container */}
        <div className="relative z-10 w-full max-w-lg flex flex-col justify-between h-full">
          {/* Top Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Activity className="w-5 h-5 text-white stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-100 to-white bg-clip-text text-transparent">
                ClinicFlow AI
              </span>
              <span className="block text-[10px] text-emerald-300 font-semibold uppercase tracking-wider">
                Smart Clinic Automation
              </span>
            </div>
          </div>

          {/* Hero Graphics & Dashboard Mockup */}
          <div className="my-auto space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 font-medium">
                <Sparkles className="w-3.5 h-3.5" /> Next-Gen Healthcare SaaS
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight leading-tight text-slate-100">
                Automate your practice, <br />
                <span className="text-emerald-400 bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                  streamline patient care.
                </span>
              </h1>
              <p className="text-emerald-200/80 text-sm leading-relaxed">
                Connect patient workflows, time-slotted appointments, WhatsApp
                notification telemetry, and intelligent reporting in one unified
                clinical hub.
              </p>
            </div>

            {/* Interactive Visual Graphic Mockup */}
            <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl border border-emerald-500/20 p-5 shadow-2xl relative">
              {/* Fake Window Controls */}
              <div className="flex items-center gap-1.5 mb-4 border-b border-slate-800 pb-3">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                <span className="text-[10px] text-slate-400 ml-2 font-mono">
                  clinicflow-dashboard_v2.0
                </span>
              </div>

              {/* Graphic Rows */}
              <div className="space-y-3.5 text-xs">
                {/* Simulated Appointment Badge */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700/50 hover:border-emerald-500/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                      <CalendarCheck2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-200">
                        Patient Appointment Confirmed
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Dr. Ananya Verma • 11:30 AM
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-400">
                    Auto-Synced
                  </span>
                </div>

                {/* Simulated WhatsApp Delivery */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-200">
                        WhatsApp Alert Sent
                      </p>
                      <p className="text-[10px] text-slate-400">
                        916207588850 • Template delivered
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-500/20 text-teal-400">
                    Live
                  </span>
                </div>

                {/* Simulated AI Assistant */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-200">
                        AI Operations Assistant
                      </p>
                      <p className="text-[10px] text-slate-400">
                        "Today's schedule summarized successfully"
                      </p>
                    </div>
                  </div>
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                </div>
              </div>
            </div>

            {/* Benefit Highlights */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="flex items-center gap-2 text-emerald-200/90">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>HIPAA-Ready Architecture</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-200/90">
                <Workflow className="w-4 h-4 text-emerald-400" />
                <span>Multi-Doctor Roster Sync</span>
              </div>
            </div>
          </div>

          {/* Footer branding */}
          <div className="text-xs text-emerald-300/60 border-t border-emerald-800/60 pt-4">
            © {new Date().getFullYear()} ClinicFlow AI. Powered by Supabase &
            Meta WhatsApp Cloud API.
          </div>
        </div>
      </div>

      {/* Right Column: Interactive Login Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 md:p-16 relative">
        {/* Subtle decorative background blur for mobile view */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none lg:hidden" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500/5 rounded-full blur-3xl pointer-events-none lg:hidden" />

        <div className="w-full max-w-md space-y-6">
          {/* Mobile-only logo header */}
          <div className="flex items-center gap-2.5 lg:hidden mb-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Activity className="w-4.5 h-4.5 text-white stroke-[2.5]" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                ClinicFlow AI
              </span>
              <span className="block text-[9px] text-emerald-600 font-semibold uppercase tracking-wider">
                Smart Clinic Management
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Sign in to your clinic workspace
            </h2>
            <p className="text-sm text-slate-500">
              Admin, Doctor, and Receptionist portal access.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="doctor@clinic.in"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-500/70 text-white font-medium text-sm rounded-xl transition-colors shadow-sm inline-flex items-center justify-center gap-2 group mt-2"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
            Setting up a new clinic?{" "}
            <Link
              to="/register"
              className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
            >
              Register Clinic Admin
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
