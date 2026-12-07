export default function KpiCard({ label, value, subtitle, icon: Icon, tone = "blue" }) {
  return (
    <div className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <div className={`kpi-icon ${tone}`}>
            <Icon size={17} strokeWidth={2} />
          </div>
        )}
      </div>
      <div className="kpi-value">{value ?? "—"}</div>
      {subtitle && <div className="kpi-sub">{subtitle}</div>}
    </div>
  );
}
