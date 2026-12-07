import { useCallback, useEffect, useState } from "react";
import { Info, Lightbulb, Users } from "lucide-react";
import { useFilters } from "../context/FilterContext";
import { fetchInsights } from "../services/api";
import LoadingBar from "../components/LoadingBar";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";

export default function InsightsPage() {
  const { filters } = useFilters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchInsights(filters)
      .then((res) => setData(res))
      .catch((err) => {
        setError(err?.response?.data?.message || "Failed to generate insights.");
      })
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const insights = data?.insights || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Insights &amp; Findings</h1>
          <p className="page-subtitle">
            Automated descriptive findings computed live from the filtered student dataset.
          </p>
        </div>
        {data && !data.empty && (
          <div className="cohort-badge">
            <Users size={14} color="#7c3aed" />
            <span>
              Computed on <strong>{data.total_students.toLocaleString()}</strong> students
            </span>
          </div>
        )}
      </div>

      {loading && <LoadingBar message="Computing dynamic findings from filtered records..." />}
      <ErrorBanner message={error} onRetry={loadData} />

      {!loading && data?.empty ? (
        <EmptyState />
      ) : (
        <>
          <div className="insights-grid">
            {insights.map((item) => (
              <article key={item.id} className="insight-card">
                <div className="insight-top">
                  <span className="insight-category">{item.category}</span>
                  {item.metric_value && (
                    <span className="insight-metric">
                      {item.metric_label}: {item.metric_value}
                    </span>
                  )}
                </div>
                <h3 className="insight-title">
                  <Lightbulb
                    size={15}
                    color="#7c3aed"
                    style={{ verticalAlign: "-2px", marginRight: "6px" }}
                  />
                  {item.title}
                </h3>
                <p className="insight-summary">{item.summary}</p>
              </article>
            ))}
          </div>

          {data?.methodology_note && (
            <div className="disclaimer-box">
              <Info size={18} color="#7c3aed" style={{ flexShrink: 0, marginTop: "2px" }} />
              <div>
                <strong style={{ color: "#0f172a" }}>Observational Research Note:</strong>{" "}
                {data.methodology_note}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
