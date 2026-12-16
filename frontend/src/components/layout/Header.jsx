import { Link } from "react-router-dom";
import { LogOut, UserCircle, Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { formatRoleLabel } from "../../utils/formatters";

export default function Header({ onOpenMobileMenu }) {
  const { profile, role, clinic, logout } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <span className="text-sm font-semibold text-slate-900">
          {clinic?.name || "ClinicFlow AI"}
        </span>
        {role && (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {formatRoleLabel(role)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Link
          to="/profile"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <UserCircle className="w-4 h-4 text-emerald-600" />
          <span className="hidden sm:inline">
            {profile?.full_name || "Profile"}
          </span>
        </Link>

        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
