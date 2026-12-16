import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarCheck,
  CalendarDays,
  CreditCard,
  BarChart3,
  Workflow,
  Plug,
  Bot,
  Settings,
  ChevronLeft,
  ChevronRight,
  Activity,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    to: "/dashboard",
    icon: LayoutDashboard,
    roles: ["super_admin", "clinic_admin", "doctor", "receptionist"],
  },
  {
    label: "Patients",
    to: "/patients",
    icon: Users,
    roles: ["super_admin", "clinic_admin", "doctor", "receptionist"],
  },
  {
    label: "Appointments",
    to: "/appointments",
    icon: CalendarCheck,
    roles: ["super_admin", "clinic_admin", "doctor", "receptionist"],
  },
  {
    label: "Calendar",
    to: "/calendar",
    icon: CalendarDays,
    roles: ["super_admin", "clinic_admin", "doctor", "receptionist"],
  },
  {
    label: "Doctors",
    to: "/doctors",
    icon: Stethoscope,
    roles: ["super_admin", "clinic_admin", "receptionist"],
  },
  {
    label: "Payments",
    to: "/payments",
    icon: CreditCard,
    roles: ["super_admin", "clinic_admin", "receptionist"],
  },
  {
    label: "Reports",
    to: "/reports",
    icon: BarChart3,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    label: "Automation Center",
    to: "/automations",
    icon: Workflow,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    label: "Integrations",
    to: "/integrations",
    icon: Plug,
    roles: ["super_admin", "clinic_admin"],
  },
  {
    label: "AI Assistant",
    to: "/ai-assistant",
    icon: Bot,
    roles: ["super_admin", "clinic_admin", "doctor", "receptionist"],
  },
  {
    label: "Settings",
    to: "/settings",
    icon: Settings,
    roles: ["super_admin", "clinic_admin"],
  },
];

export default function Sidebar({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  const { role, clinic } = useAuth();
  const visibleItems = NAV_ITEMS.filter(
    (item) => !role || item.roles.includes(role),
  );

  const renderNavLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-700"
              }`
            }
          >
            <Icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 lg:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight">
                ClinicFlow AI
              </span>
              <p className="text-[11px] text-slate-500 truncate max-w-[140px]">
                {clinic?.name}
              </p>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {renderNavLinks()}
      </aside>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-slate-200 transition-all duration-200 shrink-0 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-bold text-slate-900 tracking-tight block">
                  ClinicFlow AI
                </span>
                <span className="text-[11px] text-slate-500 truncate block">
                  {clinic?.name || "Smart Clinic"}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderNavLinks()}

        {!collapsed && (
          <div className="p-4 m-3 rounded-xl bg-emerald-50/80 border border-emerald-100">
            <p className="text-xs font-semibold text-emerald-900">
              AI & Automation Ready
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              WhatsApp reminders & Calendar sync active.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
