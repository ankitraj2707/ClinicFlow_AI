import { NavLink } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  Users,
  CalendarCheck,
  CalendarDays,
  Stethoscope,
  CreditCard,
  BarChart3,
  Workflow,
  Plug,
  Bot,
  Settings,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { clinic, role } = useAuth();
  const isAdmin = ["super_admin", "clinic_admin"].includes(role);

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/patients", label: "Patients", icon: Users },
    { to: "/appointments", label: "Appointments", icon: CalendarCheck },
    { to: "/calendar", label: "Calendar", icon: CalendarDays },
    { to: "/doctors", label: "Doctors", icon: Stethoscope },
    { to: "/payments", label: "Payments", icon: CreditCard },
    { to: "/ai-assistant", label: "AI Assistant", icon: Bot },
    ...(isAdmin
      ? [
          { to: "/reports", label: "Reports", icon: BarChart3 },
          { to: "/automations", label: "Automations", icon: Workflow },
          { to: "/integrations", label: "Integrations", icon: Plug },
          { to: "/settings", label: "Settings", icon: Settings },
        ]
      : []),
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#022c22] text-white border-r border-emerald-900/80">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-emerald-900/80 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center shadow-xs shrink-0">
            <Activity className="w-5 h-5 text-white stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold tracking-tight text-white truncate">
              ClinicFlow AI
            </p>
            <p className="text-[11px] text-emerald-300/80 truncate">
              {clinic?.name || "Clinic Workspace"}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-900"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white"
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden md:block w-64 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onClose}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-50">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
