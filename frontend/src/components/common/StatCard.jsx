export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accent = "emerald",
}) {
  const styles = {
    emerald: {
      iconBg:
        "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/20",
      borderHover: "hover:border-emerald-300",
      bar: "bg-emerald-500",
      trendText: "text-emerald-700 bg-emerald-50",
    },
    blue: {
      iconBg:
        "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-blue-500/20",
      borderHover: "hover:border-sky-300",
      bar: "bg-sky-500",
      trendText: "text-sky-700 bg-sky-50",
    },
    amber: {
      iconBg:
        "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20",
      borderHover: "hover:border-amber-300",
      bar: "bg-amber-500",
      trendText: "text-amber-700 bg-amber-50",
    },
    rose: {
      iconBg:
        "bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm shadow-rose-500/20",
      borderHover: "hover:border-rose-300",
      bar: "bg-rose-500",
      trendText: "text-rose-700 bg-rose-50",
    },
    teal: {
      iconBg:
        "bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm shadow-teal-500/20",
      borderHover: "hover:border-teal-300",
      bar: "bg-teal-500",
      trendText: "text-teal-700 bg-teal-50",
    },
  };

  const current = styles[accent] || styles.emerald;

  return (
    <div
      className={`group relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all duration-200 ${current.borderHover}`}
    >
      {/* Subtle top accent indicator */}
      <div
        className={`absolute top-0 inset-x-0 h-1 opacity-80 ${current.bar}`}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`p-3 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${current.iconBg}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {trend && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${current.trendText}`}
          >
            {trend}
          </span>
        </div>
      )}
    </div>
  );
}
