export default function PageHeader({
  badge,
  title,
  subtitle,
  icon: Icon,
  actions,
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/90 p-6 shadow-xs">
      {/* Subtle decorative medical grid & soft emerald glow */}
      <div className="absolute right-0 top-0 w-72 h-full bg-gradient-to-l from-emerald-50/80 via-teal-50/30 to-transparent pointer-events-none" />
      <svg
        className="absolute right-4 top-2 h-28 w-48 text-emerald-600/[0.06] pointer-events-none"
        viewBox="0 0 200 100"
        fill="none"
      >
        <path
          d="M0 50 H45 L60 15 L80 85 L98 35 L112 50 H200"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          {Icon && (
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm shadow-emerald-600/20 shrink-0">
              <Icon className="w-6 h-6" />
            </div>
          )}
          <div>
            {badge && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 mb-1.5">
                {badge}
              </span>
            )}
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
