export default function ChartCard({
  title,
  subtitle,
  badge,
  badgeTone = "blue",
  span2 = false,
  tall = false,
  isEmpty = false,
  emptyText = "No data available for current filters.",
  children,
}) {
  return (
    <section className={`card ${span2 ? "chart-span-2" : ""}`}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        {badge && (
          <span className={`stat-pill ${badgeTone === "purple" ? "purple" : ""}`}>
            {badge}
          </span>
        )}
      </div>
      <div className={`chart-container ${tall ? "tall" : ""}`}>
        {isEmpty ? (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            {emptyText}
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
